const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'yamio_backend',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function saveLog(sensorData, kelas_risiko, pesan_diagnosis, aksi_kontrol) {
    const { suhu, kelembaban, jarak_pakan, status_kipas } = sensorData;
    const timestamp = new Date();
    const aksi_kontrol_json = JSON.stringify(aksi_kontrol); 

    const sql = `
        INSERT INTO sensor_log 
        (timestamp, suhu, kelembaban, jarak_pakan, status_kipas, kelas_risiko, pesan_diagnosis, aksi_kontrol) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    const values = [
        timestamp, 
        suhu, 
        kelembaban, 
        jarak_pakan, 
        status_kipas, 
        kelas_risiko, 
        pesan_diagnosis, 
        aksi_kontrol_json
    ];

    try {
        const [result] = await pool.execute(sql, values);
        console.log(`[DB] Log sensor berhasil disimpan. ID: ${result.insertId}`);
        return result.insertId;
    } catch (error) {
        console.error('[DB ERROR] Gagal menyimpan log sensor:', error.message);
        throw error;
    }
}

async function fetchLatestLogs() {
    const sql = `
        SELECT timestamp, suhu, kelembaban, kelas_risiko, aksi_kontrol 
        FROM sensor_log 
        ORDER BY timestamp DESC 
        LIMIT 50 
    `;
    
    try {
        const [rows] = await pool.execute(sql);
        console.log(`[DB] Berhasil mengambil ${rows.length} log terbaru.`);
        return rows;
    } catch (error) {
        console.error('[DB ERROR] Gagal mengambil log terbaru:', error.message);
        throw error;
    }
}

module.exports = { 
    saveLog,
    fetchLatestLogs
};