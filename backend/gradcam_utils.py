"""
gradcam_utils.py — Robust Grad-CAM utilities (full-featured)
Exports:
 - get_gradcam_heatmap(model, img_array, last_conv_layer_name=None)
 - display_heatmap_terminal_blocks(heatmap, width=60, height=30)
 - generate_gradcam_base64(model, img_pil, img_array, display_in_terminal=True)
 - save_gradcam_image(model, img_pil, img_array, save_path='gradcam_output.png', display_in_terminal=True)

Works with nested Sequential/Model layers (e.g. EfficientNet inside a Model),
and falls back to input-gradient saliency when true Grad-CAM wiring fails.
"""

import io
import base64
import traceback
from typing import Optional

import numpy as np
from PIL import Image
import cv2
import tensorflow as tf
from tensorflow import keras

# ---------------------------
# Helper: ensure model built
# ---------------------------
def _ensure_model_built(model: keras.Model, sample_input: Optional[np.ndarray] = None):
    try:
        _ = model.inputs
        return True
    except Exception:
        if sample_input is None:
            sample_input = np.zeros((1, 224, 224, 3), dtype=np.float32)
        try:
            _ = model.predict(sample_input, verbose=0)
            return True
        except Exception:
            try:
                model.build(sample_input.shape)
                return True
            except Exception:
                return False

# ---------------------------
# Find last conv layer (robust to nested models)
# ---------------------------
def _find_last_conv_layer(model: keras.Model, explicit_name: Optional[str] = None):
    if explicit_name:
        try:
            return model.get_layer(explicit_name)
        except Exception:
            pass

    # Search top-level layers and descend into nested models when present
    for layer in reversed(model.layers):
        # Descend if nested
        inner_layers = getattr(layer, "layers", None)
        if inner_layers:
            for inner in reversed(inner_layers):
                try:
                    out_shape = getattr(inner, "output_shape", None)
                    if isinstance(out_shape, tuple) and len(out_shape) == 4:
                        return inner
                except Exception:
                    if "conv" in inner.__class__.__name__.lower():
                        return inner

        # Check top-level layer
        try:
            out_shape = getattr(layer, "output_shape", None)
            if isinstance(out_shape, tuple) and len(out_shape) == 4:
                return layer
        except Exception:
            if "conv" in layer.__class__.__name__.lower():
                return layer

    return None

# ---------------------------
# Fallback: input-gradient saliency
# ---------------------------
def _input_gradient_saliency(model: keras.Model, img_array: np.ndarray, pred_index: Optional[int] = None) -> Optional[np.ndarray]:
    try:
        img_tensor = tf.convert_to_tensor(img_array, dtype=tf.float32)
        with tf.GradientTape() as tape:
            tape.watch(img_tensor)
            preds = model(img_tensor, training=False)
            if pred_index is None:
                pred_index = int(tf.argmax(preds[0]))
            score = preds[:, pred_index]
        grads = tape.gradient(score, img_tensor)
        if grads is None:
            return None
        saliency = np.mean(np.abs(grads.numpy()[0]), axis=-1)
        if saliency.max() > 0:
            saliency = saliency / saliency.max()
        else:
            saliency = np.zeros_like(saliency)
        return saliency
    except Exception as e:
        print("❌ input-gradient saliency error:", e)
        traceback.print_exc()
        return None

# ---------------------------
# Main: Grad-CAM heatmap generator
# ---------------------------
def get_gradcam_heatmap(model: keras.Model, img_array: np.ndarray, pred_index: Optional[int] = None, last_conv_layer_name: Optional[str] = None) -> Optional[np.ndarray]:
    """
    Generate Grad-CAM heatmap (2D numpy array normalized 0..1).
    - model: keras model
    - img_array: (1,H,W,3) preprocessed
    - pred_index: optional class index to explain (default: model's top prediction)
    - last_conv_layer_name: optional explicit conv layer name
    """

    try:
        # Ensure model symbols exist
        _ensure_model_built(model, sample_input=img_array)

        # Auto-detect or use provided conv layer
        target_layer = _find_last_conv_layer(model, explicit_name=last_conv_layer_name)
        if target_layer is None:
            print("⚠️ No convolutional layer found — using input-gradient saliency fallback.")
            preds = model.predict(img_array)
            idx = int(np.argmax(preds[0]))
            return _input_gradient_saliency(model, img_array, idx)

        print(f"🎯 Using layer: {target_layer.name}")

        # Determine predicted index if not provided
        if pred_index is None:
            preds = model.predict(img_array)
            pred_index = int(np.argmax(preds[0]))

        # Build grad model robustly
        try:
            # Try to resolve the layer by name inside the model
            try:
                resolved_layer = model.get_layer(target_layer.name)
            except Exception:
                resolved_layer = target_layer

            # If resolved layer is itself a Model/Sequential, descend
            if hasattr(resolved_layer, "layers") and not hasattr(resolved_layer, "output_shape"):
                inner = None
                for l in reversed(resolved_layer.layers):
                    out_shape = getattr(l, "output_shape", None)
                    if isinstance(out_shape, tuple) and len(out_shape) == 4:
                        inner = l
                        break
                    if "conv" in l.__class__.__name__.lower():
                        inner = l
                        break
                if inner is not None:
                    resolved_layer = inner

            grad_model = keras.Model(inputs=model.inputs, outputs=[resolved_layer.output, model.output])

        except Exception as e:
            print("❌ get_gradcam_heatmap: failed to create grad model:", e)
            traceback.print_exc()
            # fallback
            return _input_gradient_saliency(model, img_array, pred_index)

        # Compute gradients
        with tf.GradientTape() as tape:
            conv_outputs, predictions = grad_model(tf.convert_to_tensor(img_array, dtype=tf.float32))
            class_channel = predictions[:, pred_index]

        grads = tape.gradient(class_channel, conv_outputs)
        if grads is None:
            print("⚠️ grads is None — falling back to input-gradient saliency")
            return _input_gradient_saliency(model, img_array, pred_index)

        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2)).numpy()
        conv_outputs = conv_outputs[0].numpy()

        # Weight channels
        for i in range(pooled_grads.shape[-1]):
            conv_outputs[:, :, i] *= pooled_grads[i]

        # Mean over channels to get heatmap
        heatmap = np.mean(conv_outputs, axis=-1)

        # Normalize heatmap
        heatmap = np.maximum(heatmap, 0)
        if np.max(heatmap) > 0:
            heatmap = heatmap / np.max(heatmap)
        else:
            heatmap = np.zeros_like(heatmap)

        return heatmap

    except Exception as e:
        print("❌ get_gradcam_heatmap unexpected error:", e)
        traceback.print_exc()
        return None

# ---------------------------
# Terminal visualization
# ---------------------------
def display_heatmap_terminal_blocks(heatmap: np.ndarray, width: int = 60, height: int = 30):
    if heatmap is None:
        print("No heatmap to display")
        return
    try:
        heatmap_resized = cv2.resize(heatmap, (width, height))
    except Exception:
        heatmap_resized = np.array(heatmap)

    blocks = ' ░▒▓█'
    reset = '\033[0m'

    def get_color(value):
        if value < 0.2:
            return '\033[38;5;17m'
        elif value < 0.4:
            return '\033[38;5;33m'
        elif value < 0.6:
            return '\033[38;5;46m'
        elif value < 0.8:
            return '\033[38;5;226m'
        else:
            return '\033[38;5;196m'

    print("\n" + "="*width)
    print("🌡️  GRAD-CAM HEATMAP VISUALIZATION 🌡️".center(width + 10))
    print("="*width + "\n")

    for y in range(heatmap_resized.shape[0]):
        line = ""
        for x in range(heatmap_resized.shape[1]):
            value = float(heatmap_resized[y, x])
            color = get_color(value)
            block_idx = min(int(value * (len(blocks) - 1)), len(blocks) - 1)
            line += f"{color}{blocks[block_idx]}{reset}"
        print(line)

    print("\n" + "="*width)
    print("Color scale: 🔵 Blue (low) → 🟢 Green → 🟡 Yellow → 🔴 Red (high)")
    print("="*width + "\n")

# ---------------------------
# Overlay and output helpers
# ---------------------------
def apply_heatmap_on_image(img, heatmap: np.ndarray, alpha: float = 0.4, colormap=cv2.COLORMAP_JET):
    # Convert PIL to numpy if needed
    if isinstance(img, Image.Image):
        img_np = np.array(img.convert("RGB"))
    else:
        img_np = img

    heatmap_resized = cv2.resize(heatmap, (img_np.shape[1], img_np.shape[0]))
    heatmap_colored = cv2.applyColorMap(np.uint8(255 * heatmap_resized), colormap)
    heatmap_colored = cv2.cvtColor(heatmap_colored, cv2.COLOR_BGR2RGB)

    superimposed = cv2.addWeighted(img_np.astype(np.uint8), 1 - alpha, heatmap_colored.astype(np.uint8), alpha, 0)
    return Image.fromarray(superimposed.astype(np.uint8))

def generate_gradcam_base64(model: keras.Model, img_pil: Image.Image, img_array: np.ndarray, display_in_terminal: bool = True) -> Optional[str]:
    try:
        heatmap = get_gradcam_heatmap(model, img_array)
        if heatmap is None:
            print("❌ get_gradcam_heatmap returned None")
            return None

        if display_in_terminal:
            try:
                display_heatmap_terminal_blocks(heatmap, width=60, height=30)
            except Exception:
                try:
                    print("Heatmap stats:", np.min(heatmap), np.max(heatmap), np.mean(heatmap))
                except:
                    pass

        img_resized = img_pil.resize((heatmap.shape[1], heatmap.shape[0]))
        gradcam_img = apply_heatmap_on_image(img_resized, heatmap, alpha=0.5)

        buffered = io.BytesIO()
        gradcam_img.save(buffered, format="PNG")
        img_b64 = base64.b64encode(buffered.getvalue()).decode("utf-8")
        return img_b64

    except Exception as e:
        print("❌ generate_gradcam_base64 failed:", e)
        traceback.print_exc()
        return None

def save_gradcam_image(model: keras.Model, img_pil: Image.Image, img_array: np.ndarray, save_path: str = 'gradcam_output.png', display_in_terminal: bool = True) -> bool:
    try:
        img_b64 = generate_gradcam_base64(model, img_pil, img_array, display_in_terminal=display_in_terminal)
        if img_b64 is None:
            return False

        with open(save_path, 'wb') as f:
            f.write(base64.b64decode(img_b64))
        print(f"✅ Grad-CAM saved to: {save_path}")
        return True

    except Exception as e:
        print("❌ save_gradcam_image failed:", e)
        traceback.print_exc()
        return False

# expose names for import *
__all__ = [
    "get_gradcam_heatmap",
    "display_heatmap_terminal_blocks",
    "generate_gradcam_base64",
    "save_gradcam_image",
    "apply_heatmap_on_image",
]
