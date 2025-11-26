const express = require('express');
const mqtt = require('mqtt');
const { runInference } = require('./inferenceEngine');
const { saveLog, fetchLatestLogs } = require('./dbService'); 

const app = express();
const port = 3000;

app.use(express.json());

app.get('/', (req, res) => {
    res.status(200).send('Kandang Pintar Backend berjalan. Siap menerima data MQTT.');
});

app.get('/api/logs/latest', async (req, res) => {
    try {
        const logs = await fetchLatestLogs();
        res.status(200).json({ 
            status: 'success', 
            data: logs 
        });
    } catch (error) {
        console.error('Error di /api/logs/latest:', error.message);
        res.status(500).json({ 
            status: 'error', 
            message: 'Gagal mengambil data log: ' + error.message 
        });
    }
});

app.listen(port, () => {
    console.log(`Server Express berjalan di http://localhost:${port}`);
});

const mqttClient = mqtt.connect('mqtt://localhost:1883');

mqttClient.on('connect', () => {
    console.log('✅ Terhubung ke Broker MQTT');
    mqttClient.subscribe('/kandang/monitor/sensor', (err) => {
        if (!err) {
            console.log("Berhasil subscribe ke topic sensor.");
        }
    });
});

mqttClient.on('message', async (topic, message) => {
    if (topic === '/kandang/monitor/sensor') {
        try {
            const sensorData = JSON.parse(message.toString());
            
            const { kelas_risiko, pesan_diagnosis, aksi_kontrol } = runInference(sensorData);

            await saveLog(sensorData, kelas_risiko, pesan_diagnosis, aksi_kontrol);

            if (aksi_kontrol.action !== 'NONE') {
                mqttClient.publish(
                    '/kandang/kontrol/aktuator', 
                    JSON.stringify(aksi_kontrol)
                );
            }

            mqttClient.publish(
                '/kandang/notifikasi/diagnosis', 
                JSON.stringify({ kelas: kelas_risiko, pesan: pesan_diagnosis, timestamp: new Date() })
            );
            
        } catch (e) {
            console.error("Gagal memproses pesan MQTT/DB:", e.message);
        }
    }
});