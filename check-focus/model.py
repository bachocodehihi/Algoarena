import os
from keras.preprocessing import image
import matplotlib.pyplot as plt 
import numpy as np
from keras.utils import to_categorical
import random, shutil
from keras.models import Sequential
from keras.layers import Dropout, Conv2D, Flatten, Dense, MaxPooling2D, BatchNormalization
from keras.models import load_model

# Hàm generator để tạo ra dữ liệu từ thư mục
def generator(dir, gen=image.ImageDataGenerator(rescale=1./255), shuffle=True, batch_size=1, target_size=(24,24), class_mode='categorical' ):
    return gen.flow_from_directory(dir, batch_size=batch_size, shuffle=shuffle, color_mode='grayscale', class_mode=class_mode, target_size=target_size)

# Kích thước batch và kích thước ảnh
BS = 32
TS = (24, 24)

# Tạo các batch dữ liệu cho tập huấn luyện và tập kiểm tra
train_batch = generator('D:/model/train', shuffle=True, batch_size=BS, target_size=TS)
valid_batch = generator('D:/model/val', shuffle=True, batch_size=BS, target_size=TS)

# Số bước (steps) cho mỗi epoch
SPE = len(train_batch.classes) // BS
VS = len(valid_batch.classes) // BS

print(SPE, VS)

# Tạo mô hình CNN với các lớp
model = Sequential([
    # Lớp Convolution với 32 bộ lọc, kích thước kernel là 3x3, hàm kích hoạt ReLU
    Conv2D(32, kernel_size=(3, 3), activation='relu', input_shape=(24,24,1)),
    # Lớp MaxPooling với pool size là 1x1 (có thể thay đổi nếu cần)
    MaxPooling2D(pool_size=(1,1)),
    
    # Lớp Convolution tiếp theo với 32 bộ lọc, kích thước kernel 3x3
    Conv2D(32, (3, 3), activation='relu'),
    MaxPooling2D(pool_size=(1,1)),
    
    # Lớp Convolution tiếp theo với 64 bộ lọc, kích thước kernel 3x3
    Conv2D(64, (3, 3), activation='relu'),
    MaxPooling2D(pool_size=(1,1)),
    
    # Lớp Dropout để giảm overfitting (rớt 25% các neuron)
    Dropout(0.25),
    
    # Lớp Flatten để chuyển từ không gian 2D sang 1D
    Flatten(),
    
    # Lớp Fully Connected với 128 neuron và hàm kích hoạt ReLU
    Dense(128, activation='relu'),
    
    # Lớp Dropout lần nữa với tỷ lệ 50%
    Dropout(0.5),
    
    # Lớp Output với 2 lớp (Closed/Open) sử dụng hàm softmax để tính xác suất
    Dense(2, activation='softmax')
])

# Biên dịch mô hình với tối ưu hóa Adam và hàm mất mát là categorical_crossentropy
model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy'])

# Huấn luyện mô hình với dữ liệu train và valid
model.fit_generator(train_batch, validation_data=valid_batch, epochs=15, steps_per_epoch=SPE, validation_steps=VS)

# Lưu mô hình đã huấn luyện vào tệp .h5
model.save('models/cnnCat2.h5', overwrite=True)
