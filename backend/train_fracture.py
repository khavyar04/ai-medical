import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import EfficientNetB0
from tensorflow.keras import layers, models, callbacks
import numpy as np
import os

print("=" * 60)
print("🦴 Training Fracture Detection Model (Fixed)")
print("=" * 60)

# Configuration
TRAIN_DIR = 'data/train'
IMG_SIZE = 224
BATCH_SIZE = 16
EPOCHS = 30

# Check data
if not os.path.exists(TRAIN_DIR):
    print("❌ ERROR: data/train not found!")
    exit(1)

# Count images
try:
    normal_count = len([f for f in os.listdir(f"{TRAIN_DIR}/Normal") if f.endswith(('.jpg', '.jpeg', '.png'))])
    fracture_count = len([f for f in os.listdir(f"{TRAIN_DIR}/Fracture") if f.endswith(('.jpg', '.jpeg', '.png'))])
except:
    print("❌ ERROR: Make sure you have Normal/ and Fracture/ folders in data/train/")
    exit(1)

print(f"📊 Dataset:")
print(f"  Normal: {normal_count} images")
print(f"  Fracture: {fracture_count} images")
print(f"  Total: {normal_count + fracture_count}")

if normal_count < 10 or fracture_count < 10:
    print("\n⚠️ WARNING: Very small dataset (need at least 100+ per class)")
    print("Model may not work well with so few images!")
    resp = input("Continue? (y/n): ")
    if resp.lower() != 'y':
        exit(0)

# Data augmentation
train_datagen = ImageDataGenerator(
    rescale=1./255,
    rotation_range=15,
    width_shift_range=0.2,
    height_shift_range=0.2,
    zoom_range=0.2,
    horizontal_flip=True,
    fill_mode='nearest',
    validation_split=0.2
)

# Load data
print("\n📦 Loading data...")
train_gen = train_datagen.flow_from_directory(
    TRAIN_DIR,
    target_size=(IMG_SIZE, IMG_SIZE),
    batch_size=BATCH_SIZE,
    class_mode='categorical',  # Changed to categorical
    subset='training',
    shuffle=True
)

val_gen = train_datagen.flow_from_directory(
    TRAIN_DIR,
    target_size=(IMG_SIZE, IMG_SIZE),
    batch_size=BATCH_SIZE,
    class_mode='categorical',  # Changed to categorical
    subset='validation',
    shuffle=False
)

print(f"✅ Training samples: {train_gen.samples}")
print(f"✅ Validation samples: {val_gen.samples}")
print(f"✅ Class indices: {train_gen.class_indices}")

# Build model
print("\n🏗️ Building model...")
base_model = EfficientNetB0(
    include_top=False,
    weights='imagenet',
    input_shape=(IMG_SIZE, IMG_SIZE, 3)
)
base_model.trainable = False

model = models.Sequential([
    base_model,
    layers.GlobalAveragePooling2D(),
    layers.BatchNormalization(),
    layers.Dense(256, activation='relu'),
    layers.Dropout(0.5),
    layers.BatchNormalization(),
    layers.Dense(128, activation='relu'),
    layers.Dropout(0.3),
    layers.Dense(2, activation='softmax')  # 2 classes: Normal, Fracture
])

model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=0.001),
    loss='categorical_crossentropy',
    metrics=['accuracy']
)

print(f"✅ Model built - Parameters: {model.count_params():,}")

# Callbacks
os.makedirs('models', exist_ok=True)

callbacks_list = [
    callbacks.ModelCheckpoint(
        'models/fracture_model.h5',
        monitor='val_accuracy',
        save_best_only=True,
        mode='max',
        verbose=1
    ),
    callbacks.EarlyStopping(
        monitor='val_accuracy',
        patience=5,
        restore_best_weights=True,
        verbose=1
    ),
    callbacks.ReduceLROnPlateau(
        monitor='val_loss',
        factor=0.5,
        patience=3,
        min_lr=1e-7,
        verbose=1
    )
]

# Train
print("\n🚀 Training...")
print("=" * 60)

history = model.fit(
    train_gen,
    validation_data=val_gen,
    epochs=EPOCHS,
    callbacks=callbacks_list,
    verbose=1
)

# Test predictions
print("\n🧪 Testing predictions...")
test_img, test_label = next(val_gen)
predictions = model.predict(test_img[:5], verbose=0)

print("\nSample predictions:")
for i, pred in enumerate(predictions):
    print(f"Image {i+1}: Normal={pred[0]:.3f}, Fracture={pred[1]:.3f}")

# Evaluate
print("\n📊 Final Evaluation:")
results = model.evaluate(val_gen, verbose=0)
print(f"Validation Loss: {results[0]:.4f}")
print(f"Validation Accuracy: {results[1]*100:.2f}%")

# Save
model.save('models/fracture_model.h5')
print(f"\n✅ Model saved: models/fracture_model.h5")
print("=" * 60)

# Save class indices
import json
with open('models/class_indices.json', 'w') as f:
    json.dump(train_gen.class_indices, f)
print("✅ Class indices saved: models/class_indices.json")

print("\n🎉 Training complete!")
print("\nNext steps:")
print("1. Restart Flask: python fracture_app.py")
print("2. Test in browser: http://localhost:3000/fracture-detection")