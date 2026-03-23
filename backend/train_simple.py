import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import EfficientNetB0
from tensorflow.keras import layers, models, callbacks
import os

print("=" * 60)
print("🦴 Training Fracture Detection Model")
print("=" * 60)

# Configuration
TRAIN_DIR = 'data/train'
IMG_SIZE = 224
BATCH_SIZE = 16
EPOCHS = 20

# Check if data exists
if not os.path.exists(TRAIN_DIR):
    print("❌ ERROR: data/train folder not found!")
    print("Please organize your images first:")
    print("  data/train/Normal/")
    print("  data/train/Fracture/")
    exit(1)

# Count images
normal_count = len(os.listdir(os.path.join(TRAIN_DIR, 'Normal'))) if os.path.exists(os.path.join(TRAIN_DIR, 'Normal')) else 0
fracture_count = len(os.listdir(os.path.join(TRAIN_DIR, 'Fracture'))) if os.path.exists(os.path.join(TRAIN_DIR, 'Fracture')) else 0

print(f"📊 Dataset:")
print(f"  Normal images: {normal_count}")
print(f"  Fracture images: {fracture_count}")
print(f"  Total: {normal_count + fracture_count}")
print()

if normal_count < 10 or fracture_count < 10:
    print("⚠️ WARNING: Very small dataset!")
    print("Recommended: At least 100 images per class")
    response = input("Continue anyway? (y/n): ")
    if response.lower() != 'y':
        exit(0)

# Data augmentation
train_datagen = ImageDataGenerator(
    rescale=1./255,
    rotation_range=20,
    width_shift_range=0.2,
    height_shift_range=0.2,
    shear_range=0.2,
    zoom_range=0.2,
    horizontal_flip=True,
    validation_split=0.2
)

# Load data
print("📦 Loading training data...")
train_gen = train_datagen.flow_from_directory(
    TRAIN_DIR,
    target_size=(IMG_SIZE, IMG_SIZE),
    batch_size=BATCH_SIZE,
    class_mode='binary',
    subset='training',
    shuffle=True
)

print("📦 Loading validation data...")
val_gen = train_datagen.flow_from_directory(
    TRAIN_DIR,
    target_size=(IMG_SIZE, IMG_SIZE),
    batch_size=BATCH_SIZE,
    class_mode='binary',
    subset='validation',
    shuffle=False
)

print(f"\n✓ Training samples: {train_gen.samples}")
print(f"✓ Validation samples: {val_gen.samples}")
print(f"✓ Classes: {list(train_gen.class_indices.keys())}")
print()

# Build model
print("🏗️ Building model...")
base_model = EfficientNetB0(
    include_top=False,
    weights='imagenet',
    input_shape=(IMG_SIZE, IMG_SIZE, 3)
)
base_model.trainable = False

model = models.Sequential([
    base_model,
    layers.GlobalAveragePooling2D(),
    layers.Dense(256, activation='relu'),
    layers.Dropout(0.5),
    layers.Dense(128, activation='relu'),
    layers.Dropout(0.3),
    layers.Dense(1, activation='sigmoid')
])

model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=0.001),
    loss='binary_crossentropy',
    metrics=['accuracy', 'precision', 'recall']
)

print("✓ Model built")
print(f"Total parameters: {model.count_params():,}")
print()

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
        monitor='val_loss',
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
print("🚀 Starting training...")
print("=" * 60)

history = model.fit(
    train_gen,
    validation_data=val_gen,
    epochs=EPOCHS,
    callbacks=callbacks_list,
    verbose=1
)

# Evaluate
print("\n" + "=" * 60)
print("📊 Final Results:")
print("=" * 60)
results = model.evaluate(val_gen, verbose=0)
print(f"Validation Loss: {results[0]:.4f}")
print(f"Validation Accuracy: {results[1]*100:.2f}%")
print(f"Validation Precision: {results[2]:.4f}")
print(f"Validation Recall: {results[3]:.4f}")

# Save
model.save('models/fracture_model.h5')
print(f"\n✅ Model saved to: models/fracture_model.h5")
print("=" * 60)
print("🎉 Training complete!")
print("\nYou can now use this model in your Flask API")
print("Run: python fracture_app.py")