from flask import Flask, request, jsonify
import cv2
import numpy as np
from keras.models import load_model
# from pygame import mixer
import os
from flask_cors import CORS

app = Flask(__name__)

CORS(app)

# Khởi tạo âm thanh cảnh báo
# mixer.init()
# sound = mixer.Sound('alarm.wav')

# Load mô hình và các tệp Haar Cascade
face = cv2.CascadeClassifier('haar cascade files/haarcascade_frontalface_alt.xml')
leye = cv2.CascadeClassifier('haar cascade files/haarcascade_lefteye_2splits.xml')
reye = cv2.CascadeClassifier('haar cascade files/haarcascade_righteye_2splits.xml')
model = load_model('models/cnncat2.h5')

# Nhãn
labels = ['Closed', 'Open']

@app.route("/")
def hello():
    return "Hello, Drowsiness Detection API!"

@app.route('/detect', methods=['POST'])
def detect_drowsiness():
    try:
        # Đọc file ảnh từ request
        file = request.files['image']
        print(file)
        if not file:
            return jsonify({"error": "No file provided"}), 400
        
        # Load ảnh và chuyển thành grayscale
        np_img = np.frombuffer(file.read(), np.uint8)
        frame = cv2.imdecode(np_img, cv2.IMREAD_COLOR)
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

        # Phát hiện mắt trái và mắt phải
        left_eye = leye.detectMultiScale(gray)
        right_eye = reye.detectMultiScale(gray)

        lpred = rpred = [0]  # Default trạng thái là "Open"

        for (x, y, w, h) in right_eye:
            r_eye = gray[y:y + h, x:x + w]
            r_eye = cv2.resize(r_eye, (24, 24))
            r_eye = r_eye / 255.0
            r_eye = r_eye.reshape(24, 24, -1)
            r_eye = np.expand_dims(r_eye, axis=0)
            rpred = np.argmax(model.predict(r_eye), axis=1)
            break

        for (x, y, w, h) in left_eye:
            l_eye = gray[y:y + h, x:x + w]
            l_eye = cv2.resize(l_eye, (24, 24))
            l_eye = l_eye / 255.0
            l_eye = l_eye.reshape(24, 24, -1)
            l_eye = np.expand_dims(l_eye, axis=0)
            lpred = np.argmax(model.predict(l_eye), axis=1)
            break

        # Xác định trạng thái mắt
        if rpred[0] == 0 and lpred[0] == 0:
            status = "Closed"
        else:
            status = "Open"

        return jsonify({"status": status}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True)
