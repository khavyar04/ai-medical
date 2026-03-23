# train_model.py
import os
import numpy as np
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from tensorflow.keras.applications import EfficientNetB0
from tensorflow.keras.applications.efficientnet import preprocess_input
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from sklearn.utils import class_weight
from datetime import datetime
import matplotlib.pyplot as plt

# CONFIG
DATA_DIR = 'data/train'  # structure: data/train/Normal, data/train/Fracture
MODEL_SAVE_PATH = 'models/fracture_effnetb0_best.h5'
IMG_SIZE = (224,224)
BATCH_SIZE = 16
EPOCHS = 30
SEED = 42

os.makedirs(os.path.dirname(MODEL_SAVE_PATH), exist_ok=True)

print("="*60)
print("TRAINING FRACTURE DETECTION")
print("="*60)
print(f"TF Version: {tf.__version__}")
print(f"GPU available: {len(tf.config.list_physical_devices('GPU')) > 0}")

if not os.path.exists(DATA_DIR):
    print(f"❌ Data directory not found: {DATA_DIR}")
    exit(1)

def create_generators():
    train_datagen = ImageDataGenerator(
        preprocessing_function=preprocess_input,
        rotation_range=15,
        width_shift_range=0.12,
        height_shift_range=0.12,
        zoom_range=0.12,
        brightness_range=(0.9,1.1),
        horizontal_flip=False,
        validation_split=0.2
    )
    val_datagen = ImageDataGenerator(preprocessing_function=preprocess_input, validation_split=0.2)

    train_gen = train_datagen.flow_from_directory(
        DATA_DIR,
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode='categorical',
        subset='training',
        shuffle=True,
        seed=SEED
    )
    val_gen = val_datagen.flow_from_directory(
        DATA_DIR,
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode='categorical',
        subset='validation',
        shuffle=False,
        seed=SEED
    )
    return train_gen, val_gen

def build_model(num_classes=2):
    inputs = layers.Input(shape=(*IMG_SIZE, 3))
    base = EfficientNetB0(include_top=False, weights='imagenet', input_tensor=inputs)
    base.trainable = False
    x = base.output
    x = layers.GlobalAveragePooling2D()(x)
    x = layers.Dense(256, activation='relu')(x)
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.5)(x)
    x = layers.Dense(128, activation='relu')(x)
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.3)(x)
    outputs = layers.Dense(num_classes, activation='softmax')(x)
    model = keras.Model(inputs=inputs, outputs=outputs)
    return model, base

def plot_history(history, save_path='models/training_history.png'):
    plt.figure(figsize=(10,4))
    plt.subplot(1,2,1)
    plt.plot(history.history['accuracy'], label='train_acc')
    plt.plot(history.history['val_accuracy'], label='val_acc')
    plt.legend(); plt.title('Accuracy')
    plt.subplot(1,2,2)
    plt.plot(history.history['loss'], label='train_loss')
    plt.plot(history.history['val_loss'], label='val_loss')
    plt.legend(); plt.title('Loss')
    plt.tight_layout()
    plt.savefig(save_path, dpi=200)
    plt.close()
    print(f"Saved training plot: {save_path}")

def main():
    train_gen, val_gen = create_generators()
    num_classes = len(train_gen.class_indices)
    print(f"Classes: {train_gen.class_indices}")

    model, base = build_model(num_classes=num_classes)
    model.compile(optimizer=keras.optimizers.Adam(learning_rate=1e-4),
                  loss='categorical_crossentropy',
                  metrics=['accuracy'])

    checkpoint = keras.callbacks.ModelCheckpoint(MODEL_SAVE_PATH, monitor='val_accuracy', save_best_only=True, verbose=1)
    reduce_lr = keras.callbacks.ReduceLROnPlateau(monitor='val_loss', factor=0.5, patience=3, min_lr=1e-7, verbose=1)
    early = keras.callbacks.EarlyStopping(monitor='val_loss', patience=7, restore_best_weights=True, verbose=1)
    tb = keras.callbacks.TensorBoard(log_dir=f'logs/{datetime.now().strftime("%Y%m%d_%H%M%S")}')

    history = model.fit(train_gen, validation_data=val_gen, epochs=EPOCHS, callbacks=[checkpoint, reduce_lr, early, tb], verbose=1)

    plot_history(history)
    print("Training complete. Best model saved to:", MODEL_SAVE_PATH)

    # Fine-tune last layers
    print("Unfreezing last 30% of base model for fine-tuning...")
    total = len(base.layers)
    unfreeze_at = int(total * 0.7)
    for layer in base.layers[unfreeze_at:]:
        layer.trainable = True

    model.compile(optimizer=keras.optimizers.Adam(learning_rate=1e-5),
                  loss='categorical_crossentropy',
                  metrics=['accuracy'])

    history_ft = model.fit(train_gen, validation_data=val_gen, epochs=10, callbacks=[checkpoint, reduce_lr, early, tb], verbose=1)
    plot_history(history)  # optional append
    model.save(MODEL_SAVE_PATH)
    print("Final model saved:", MODEL_SAVE_PATH)

if __name__ == '__main__':
    main()
