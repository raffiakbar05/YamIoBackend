/**
 * @param {object} data
 * @returns {object}
 */
function runInference(data) {
    const { suhu, kelembaban, jarak_pakan, status_kipas } = data;
    let kelas_risiko = 'A (Optimal)';
    let pesan_diagnosis = 'Lingkungan stabil, semua parameter normal.';
    let aksi_kontrol = { action: 'NONE' };

    if (suhu === 0 || suhu === 999 || kelembaban > 100 || kelembaban < 0) {
        kelas_risiko = 'D (Gagal Sistem)';
        pesan_diagnosis = 'Sensor DHT22 Rusak atau Terputus. Cek sambungan perangkat keras!';
        aksi_kontrol = { action: 'fan_pwm', value: 255 }; 
        return { kelas_risiko, pesan_diagnosis, aksi_kontrol };
    }

    if (jarak_pakan > 15) { 
        kelas_risiko = 'C (Kritis)';
        pesan_diagnosis = 'Pakan Habis. Memerlukan intervensi servo untuk mengisi ulang.';
        aksi_kontrol = { action: 'servo_feed', value: 1 }; 
        return { kelas_risiko, pesan_diagnosis, aksi_kontrol };
    }

    if (suhu > 32) {
        if (status_kipas === 0) {
            kelas_risiko = 'C (Kritis)';
            pesan_diagnosis = 'BAHAYA! Risiko Mortalitas Tinggi Akibat Kipas Mati. Menyalakan Kipas Penuh.';
            aksi_kontrol = { action: 'fan_pwm', value: 255 }; 
        } else {
            kelas_risiko = 'B (Peringatan)';
            pesan_diagnosis = 'Kipas Bekerja, Namun Suhu Masih Tinggi (>30°C).';
            if (status_kipas < 255) {
                 aksi_kontrol = { action: 'fan_pwm', value: 255 }; 
            }
        }
    } else if (suhu > 28 && suhu <= 32) {
         kelas_risiko = 'B (Peringatan)';
         pesan_diagnosis = 'Suhu mendekati batas optimal. Kipas disetel otomatis.';
         aksi_kontrol = { action: 'fan_pwm', value: 180 }; 
    }
    
    return { kelas_risiko, pesan_diagnosis, aksi_kontrol };
}

module.exports = { runInference };