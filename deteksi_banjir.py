import cv2
import numpy as np
import winsound
from datetime import datetime

# ==========================================
# PROGRAM PENDETEKSI BANJIR VISUAL + ALARM
# ==========================================

# Membuka kamera
cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("Kamera tidak dapat dibuka!")
    exit()

# ==========================================
# BATAS PERSENTASE BANJIR
# ==========================================
BANJIR_THRESHOLD = 35

print("Sistem Deteksi Banjir Aktif...")
print("Tekan tombol Q untuk keluar")

while True:

    # Membaca frame kamera
    ret, frame = cap.read()

    if not ret:
        print("Frame gagal dibaca")
        break

    # ==========================================
    # RESIZE FRAME
    # ==========================================
    frame = cv2.resize(frame, (800, 500))

    # ==========================================
    # KONVERSI WARNA KE HSV
    # ==========================================
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)

    # ==========================================
    # DETEKSI WARNA AIR
    # ==========================================
    lower_water = np.array([80, 20, 20])
    upper_water = np.array([140, 255, 255])

    mask = cv2.inRange(hsv, lower_water, upper_water)

    # ==========================================
    # MEMBERSIHKAN NOISE
    # ==========================================
    kernel = np.ones((5, 5), np.uint8)

    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)

    # ==========================================
    # HITUNG AREA AIR
    # ==========================================
    water_pixels = cv2.countNonZero(mask)
    total_pixels = frame.shape[0] * frame.shape[1]

    water_percentage = (water_pixels / total_pixels) * 100

    # ==========================================
    # STATUS BANJIR
    # ==========================================
    if water_percentage > BANJIR_THRESHOLD:

        status = "BANJIR"
        color = (0, 0, 255)

        # Alarm bunyi
        winsound.Beep(1000, 500)

    else:

        status = "AMAN"
        color = (0, 255, 0)

    # ==========================================
    # DETEKSI KONTUR AIR
    # ==========================================
    contours, _ = cv2.findContours(
        mask,
        cv2.RETR_EXTERNAL,
        cv2.CHAIN_APPROX_SIMPLE
    )

    for cnt in contours:

        area = cv2.contourArea(cnt)

        if area > 1000:

            x, y, w, h = cv2.boundingRect(cnt)

            # Kotak area air
            cv2.rectangle(
                frame,
                (x, y),
                (x + w, y + h),
                (255, 0, 0),
                2
            )

            # Label area air
            cv2.putText(
                frame,
                "Area Air",
                (x, y - 10),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 0, 0),
                2
            )

    # ==========================================
    # GARIS BATAS AIR
    # ==========================================
    cv2.line(
        frame,
        (0, 170),
        (800, 170),
        (255, 0, 0),
        2
    )

    # ==========================================
    # WAKTU
    # ==========================================
    current_time = datetime.now().strftime("%H:%M:%S")

    # ==========================================
    # TAMPILKAN STATUS
    # ==========================================
    cv2.putText(
        frame,
        f"Status : {status}",
        (20, 40),
        cv2.FONT_HERSHEY_SIMPLEX,
        1,
        color,
        3
    )

    cv2.putText(
        frame,
        f"Ketinggian Air : {water_percentage:.2f}%",
        (20, 90),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.8,
        (255, 255, 255),
        2
    )

    cv2.putText(
        frame,
        f"Waktu : {current_time}",
        (20, 130),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.7,
        (255, 255, 0),
        2
    )

    # ==========================================
    # TAMPILKAN WINDOW
    # ==========================================
    cv2.imshow("Deteksi Banjir", frame)
    cv2.imshow("Mask Air", mask)

    # ==========================================
    # TOMBOL KELUAR
    # ==========================================
    key = cv2.waitKey(1)

    if key == ord('q'):
        break

# ==========================================
# TUTUP PROGRAM
# ==========================================
cap.release()
cv2.destroyAllWindows()