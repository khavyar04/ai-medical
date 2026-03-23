# diagnose_model.py
import tensorflow as tf
import numpy as np

def print_model_diagnostics(model):
    print("\n=== MODEL SUMMARY ===")
    try:
        model.summary()
    except Exception as e:
        print("Could not print model.summary():", e)

    print("\n=== LAYER DIAGNOSTICS ===")
    conv_layers = []
    for i, layer in enumerate(getattr(model, "layers", [])):
        print(f"\n[{i}] name={layer.name} type={type(layer).__name__}")
        # Try to print input/output attributes existence (symbolic)
        has_input = hasattr(layer, "input")
        has_inputs = hasattr(layer, "inputs")
        has_output = hasattr(layer, "output")
        has_outputs = hasattr(layer, "outputs")
        print(f"    has input? {has_input}  has inputs? {has_inputs}")
        print(f"    has output? {has_output}  has outputs? {has_outputs}")
        # output_shape if accessible
        try:
            print(f"    output_shape: {layer.output_shape}")
        except Exception:
            print("    output_shape: <unavailable>")

        # If nested model, inspect its top-level layers
        if isinstance(layer, tf.keras.Model):
            print("    -> Nested model detected. Listing its first 8 sublayers:")
            for j, sub in enumerate(layer.layers[:8]):
                try:
                    print(f"      [{j}] {sub.name} ({type(sub).__name__}) out_shape={getattr(sub, 'output_shape', None)}"
                          f" input_exists={hasattr(sub, 'input')} output_exists={hasattr(sub, 'output')}")
                except Exception:
                    print(f"      [{j}] {sub.name} ({type(sub).__name__}) <meta unavailable>")

        # record conv-like layers
        try:
            if isinstance(layer, tf.keras.layers.Conv2D) or 'conv' in layer.name.lower():
                conv_layers.append((i, layer.name, type(layer).__name__, getattr(layer, "output_shape", None)))
        except Exception:
            pass

    print("\n=== SUMMARY: Conv-like layers found ===")
    for item in conv_layers:
        print("  index:", item[0], "name:", item[1], "type:", item[2], "out_shape:", item[3])

    print("\n=== DONE DIAGNOSTICS ===")

# Example usage:
if __name__ == "__main__":
    import sys, os
    # Assumes usage.py loads model path; adapt if needed:
    model_path = "models/fracture_model.h5"
    if not os.path.exists(model_path):
        print("Model file not found at", model_path)
        sys.exit(1)
    model = tf.keras.models.load_model(model_path)
    print_model_diagnostics(model)
