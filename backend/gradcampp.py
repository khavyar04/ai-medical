"""
gradcam_utils.py - Grad-CAM++ Visualization for Fracture Detection
Place this file in your project root directory
"""

import numpy as np
import tensorflow as tf
from tensorflow import keras
import cv2
from PIL import Image
import io
import base64

def get_gradcam_heatmap(model, img_array, pred_index=None, layer_name=None):
    """
    Generate Grad-CAM++ heatmap
    
    Args:
        model: Keras model
        img_array: Preprocessed image array (1, 224, 224, 3)
        pred_index: Class index to visualize (None = predicted class)
        layer_name: Layer to visualize (None = auto-detect last conv layer)
    
    Returns:
        heatmap: Numpy array of heatmap
    """
    
    # Find last convolutional layer if not specified
    if layer_name is None:
        for layer in reversed(model.layers):
            if len(layer.output_shape) == 4:  # Conv layer has 4D output
                layer_name = layer.name
                break
    
    if layer_name is None:
        print("⚠️ No convolutional layer found")
        return None
    
    print(f"🎯 Using layer: {layer_name}")
    
    # Create a model that maps input to activations + output
    grad_model = keras.Model(
        inputs=[model.input],
        outputs=[model.get_layer(layer_name).output, model.output]
    )
    
    # Compute gradient of top predicted class
    with tf.GradientTape() as tape:
        conv_outputs, predictions = grad_model(img_array)
        
        # Get predicted class if not specified
        if pred_index is None:
            pred_index = tf.argmax(predictions[0])
        
        # Get the score for the predicted class
        class_channel = predictions[:, pred_index]
    
    # Gradient of the output with respect to the conv layer
    grads = tape.gradient(class_channel, conv_outputs)
    
    # Grad-CAM++ implementation
    # Get weights using global average pooling on gradients
    pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
    
    # Weight the channels by the gradient importance
    conv_outputs = conv_outputs[0]
    pooled_grads = pooled_grads.numpy()
    
    for i in range(pooled_grads.shape[-1]):
        conv_outputs[:, :, i] *= pooled_grads[i]
    
    # Average over all the filters to get heatmap
    heatmap = np.mean(conv_outputs, axis=-1)
    
    # Normalize heatmap
    heatmap = np.maximum(heatmap, 0)  # ReLU
    if np.max(heatmap) != 0:
        heatmap = heatmap / np.max(heatmap)
    
    return heatmap

def display_heatmap_terminal(heatmap, width=80, height=40):
    """
    Display heatmap as ASCII art in terminal with colors
    
    Args:
        heatmap: Numpy array of heatmap values (0-1)
        width: Terminal width in characters
        height: Terminal height in characters
    """
    
    # Resize heatmap to terminal dimensions
    heatmap_resized = cv2.resize(heatmap, (width, height))
    
    # ANSI color codes for heatmap (blue -> cyan -> green -> yellow -> red)
    colors = [
        '\033[38;5;17m',   # Dark blue
        '\033[38;5;18m',   # Blue
        '\033[38;5;19m',   # Blue
        '\033[38;5;20m',   # Blue
        '\033[38;5;21m',   # Light blue
        '\033[38;5;27m',   # Cyan
        '\033[38;5;33m',   # Cyan
        '\033[38;5;39m',   # Cyan
        '\033[38;5;45m',   # Light cyan
        '\033[38;5;51m',   # Aqua
        '\033[38;5;46m',   # Green
        '\033[38;5;47m',   # Light green
        '\033[38;5;82m',   # Green
        '\033[38;5;118m',  # Yellow-green
        '\033[38;5;154m',  # Yellow-green
        '\033[38;5;190m',  # Yellow
        '\033[38;5;226m',  # Yellow
        '\033[38;5;220m',  # Orange
        '\033[38;5;214m',  # Orange
        '\033[38;5;208m',  # Orange
        '\033[38;5;202m',  # Orange-red
        '\033[38;5;196m',  # Red
        '\033[38;5;197m',  # Red
        '\033[38;5;198m',  # Bright red
    ]
    
    reset_color = '\033[0m'
    
    # Characters for different intensity levels (darker to brighter)
    intensity_chars = ' ░▒▓█'
    
    print("\n" + "="*width)
    print("🔥 GRAD-CAM HEATMAP VISUALIZATION 🔥".center(width))
    print("="*width + "\n")
    
    # Display heatmap
    for y in range(height):
        line = ""
        for x in range(width):
            value = heatmap_resized[y, x]
            
            # Select color based on intensity
            color_idx = int(value * (len(colors) - 1))
            color = colors[color_idx]
            
            # Select character based on intensity
            char_idx = int(value * (len(intensity_chars) - 1))
            char = intensity_chars[char_idx]
            
            line += f"{color}{char}{reset_color}"
        
        print(line)
    
    print("\n" + "="*width)
    print("Legend: Low activation (blue/dark) → High activation (red/bright)")
    print("="*width + "\n")

def display_heatmap_terminal_simple(heatmap, width=60, height=30):
    """
    Display heatmap as simple ASCII art (no colors, works everywhere)
    
    Args:
        heatmap: Numpy array of heatmap values (0-1)
        width: Terminal width in characters
        height: Terminal height in characters
    """
    
    # Resize heatmap to terminal dimensions
    heatmap_resized = cv2.resize(heatmap, (width, height))
    
    # ASCII characters for different intensity levels
    chars = ' .:-=+*#%@'
    
    print("\n" + "="*width)
    print("GRAD-CAM HEATMAP".center(width))
    print("="*width + "\n")
    
    for y in range(height):
        line = ""
        for x in range(width):
            value = heatmap_resized[y, x]
            char_idx = int(value * (len(chars) - 1))
            line += chars[char_idx]
        print(line)
    
    print("\n" + "="*width)
    print(f"Legend: {chars[0]} (low) → {chars[-1]} (high)")
    print("="*width + "\n")

def display_heatmap_terminal_blocks(heatmap, width=60, height=30):
    """
    Display heatmap using Unicode block characters with colors
    
    Args:
        heatmap: Numpy array of heatmap values (0-1)
        width: Terminal width in characters
        height: Terminal height in characters
    """
    
    # Resize heatmap to terminal dimensions
    heatmap_resized = cv2.resize(heatmap, (width, height))
    
    # Unicode block characters for smooth gradient
    blocks = ' ░▒▓█'
    
    # Color gradient (blue to red)
    def get_color(value):
        if value < 0.2:
            return '\033[38;5;17m'    # Dark blue
        elif value < 0.4:
            return '\033[38;5;33m'    # Cyan
        elif value < 0.6:
            return '\033[38;5;46m'    # Green
        elif value < 0.8:
            return '\033[38;5;226m'   # Yellow
        else:
            return '\033[38;5;196m'   # Red
    
    reset = '\033[0m'
    
    print("\n" + "="*width)
    print("🌡️  GRAD-CAM HEATMAP VISUALIZATION 🌡️".center(width + 10))
    print("="*width + "\n")
    
    for y in range(height):
        line = ""
        for x in range(width):
            value = heatmap_resized[y, x]
            color = get_color(value)
            block_idx = min(int(value * len(blocks)), len(blocks) - 1)
            line += f"{color}{blocks[block_idx]}{reset}"
        print(line)
    
    print("\n" + "="*width)
    print("Color scale: 🔵 Blue (low) → 🟢 Green → 🟡 Yellow → 🔴 Red (high)")
    print("="*width + "\n")

def display_heatmap_stats(heatmap):
    """
    Display statistical information about the heatmap
    
    Args:
        heatmap: Numpy array of heatmap values
    """
    
    print("\n" + "="*60)
    print("📊 HEATMAP STATISTICS")
    print("="*60)
    
    print(f"Shape: {heatmap.shape}")
    print(f"Min value: {np.min(heatmap):.4f}")
    print(f"Max value: {np.max(heatmap):.4f}")
    print(f"Mean value: {np.mean(heatmap):.4f}")
    print(f"Std deviation: {np.std(heatmap):.4f}")
    
    # Find regions of high activation
    threshold = 0.7
    high_activation = np.where(heatmap > threshold)
    
    if len(high_activation[0]) > 0:
        print(f"\n🔥 High activation regions (>{threshold}):")
        print(f"   Number of pixels: {len(high_activation[0])}")
        print(f"   Percentage: {len(high_activation[0]) / heatmap.size * 100:.2f}%")
        
        # Find centroid of high activation
        cy = int(np.mean(high_activation[0]))
        cx = int(np.mean(high_activation[1]))
        print(f"   Centroid: ({cx}, {cy})")
    else:
        print("\n⚠️ No high activation regions found")
    
    print("="*60 + "\n")

def apply_heatmap_on_image(img, heatmap, alpha=0.4, colormap=cv2.COLORMAP_JET):
    """
    Overlay heatmap on original image
    
    Args:
        img: PIL Image or numpy array
        heatmap: Grad-CAM heatmap
        alpha: Transparency of heatmap (0-1)
        colormap: OpenCV colormap
    
    Returns:
        superimposed_img: PIL Image with heatmap overlay
    """
    
    # Convert PIL to numpy if needed
    if isinstance(img, Image.Image):
        img = np.array(img)
    
    # Resize heatmap to match image size
    heatmap_resized = cv2.resize(heatmap, (img.shape[1], img.shape[0]))
    
    # Convert heatmap to RGB
    heatmap_colored = cv2.applyColorMap(
        np.uint8(255 * heatmap_resized), 
        colormap
    )
    heatmap_colored = cv2.cvtColor(heatmap_colored, cv2.COLOR_BGR2RGB)
    
    # Ensure image is RGB
    if len(img.shape) == 2:
        img = cv2.cvtColor(img, cv2.COLOR_GRAY2RGB)
    
    # Superimpose heatmap on image
    superimposed = cv2.addWeighted(
        img, 
        1 - alpha, 
        heatmap_colored, 
        alpha, 
        0
    )
    
    return Image.fromarray(superimposed.astype(np.uint8))

def generate_gradcam_base64(model, img_pil, img_array, display_in_terminal=True):
    """
    Generate Grad-CAM visualization and return as base64 string
    
    Args:
        model: Keras model
        img_pil: PIL Image (original)
        img_array: Preprocessed numpy array for model
        display_in_terminal: Whether to display heatmap in terminal
    
    Returns:
        base64_str: Base64 encoded PNG image
    """
    
    try:
        # Generate heatmap
        heatmap = get_gradcam_heatmap(model, img_array)
        
        if heatmap is None:
            return None
        
        # Display in terminal if requested
        if display_in_terminal:
            print("\n🔍 Displaying Grad-CAM heatmap in terminal...\n")
            
            # Try colored version first, fallback to simple if it fails
            try:
                display_heatmap_terminal_blocks(heatmap, width=60, height=30)
            except:
                print("⚠️ Colored display not supported, using simple ASCII...")
                display_heatmap_terminal_simple(heatmap, width=60, height=30)
            
            # Show statistics
            display_heatmap_stats(heatmap)
        
        # Resize original image to 224x224 for overlay
        img_resized = img_pil.resize((224, 224))
        
        # Apply heatmap
        gradcam_img = apply_heatmap_on_image(img_resized, heatmap, alpha=0.5)
        
        # Convert to base64
        buffered = io.BytesIO()
        gradcam_img.save(buffered, format="PNG")
        img_base64 = base64.b64encode(buffered.getvalue()).decode('utf-8')
        
        return img_base64
        
    except Exception as e:
        print(f"❌ Grad-CAM generation failed: {e}")
        import traceback
        traceback.print_exc()
        return None

def save_gradcam_image(model, img_pil, img_array, save_path='gradcam_output.png', display_in_terminal=True):
    """
    Generate and save Grad-CAM visualization
    
    Args:
        model: Keras model
        img_pil: PIL Image (original)
        img_array: Preprocessed numpy array for model
        save_path: Path to save output image
        display_in_terminal: Whether to display heatmap in terminal
    """
    
    try:
        heatmap = get_gradcam_heatmap(model, img_array)
        
        if heatmap is None:
            print("⚠️ Could not generate heatmap")
            return False
        
        # Display in terminal if requested
        if display_in_terminal:
            print("\n🔍 Displaying Grad-CAM heatmap in terminal...\n")
            
            try:
                display_heatmap_terminal_blocks(heatmap, width=60, height=30)
            except:
                print("⚠️ Colored display not supported, using simple ASCII...")
                display_heatmap_terminal_simple(heatmap, width=60, height=30)
            
            display_heatmap_stats(heatmap)
        
        img_resized = img_pil.resize((224, 224))
        gradcam_img = apply_heatmap_on_image(img_resized, heatmap, alpha=0.5)
        
        gradcam_img.save(save_path)
        print(f"✅ Grad-CAM saved to: {save_path}")
        return True
        
    except Exception as e:
        print(f"❌ Failed to save Grad-CAM: {e}")
        import traceback
        traceback.print_exc()
        return False