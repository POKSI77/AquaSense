const express = require('express');
const mqtt = require('mqtt');
const { initializeApp, cert } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const cors = require('cors');
const fs = require('fs');

const app = express();
const corsOptions = {
  origin: '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'ngrok-skip-browser-warning'],
  optionsSuccessStatus: 204,
};
app.use(cors(corsOptions));
app.use(express.json());

// ==========================================
// 1. KONFIGURASI FIREBASE & MQTT
// ==========================================
const PORT = 3000;
const FIREBASE_DB_URL = 'https://aquasense-iot-a06db-default-rtdb.asia-southeast1.firebasedatabase.app';

const MQTT_BROKER  = 'mqtt://broker.hivemq.com:1883';
const TOPIC_DATA   = 'aquasense/kel8_2026/data';
const TOPIC_STATUS = 'aquasense/kel8_2026/status';
const TOPIC_CMD    = 'aquasense/kel8_2026/cmd';

if (!fs.existsSync('./serviceAccountKey.json')) {
  console.error('[ERROR] File serviceAccountKey.json belum ada di folder aquasense-backend!');
  process.exit(1);
}

const serviceAccount = require('./serviceAccountKey.json');
initializeApp({
  credential: cert(serviceAccount),
  databaseURL: FIREBASE_DB_URL,
});

const db = getDatabase();
const rootRef = db.ref('aquasense');
console.log('[FIREBASE] Terhubung ke Firebase Realtime Database');

let sesiAktif = 1;
let deviceConnection = 'OFFLINE';
let latestTelemetry = null;

// Sinkronkan nomor sesi terakhir dari Firebase saat server menyala
rootRef.child('sesi_aktif').once('value', (snapshot) => {
  if (snapshot.exists()) {
    sesiAktif = snapshot.val();
  } else {
    rootRef.child('sesi_aktif').set(sesiAktif);
  }
});

// ==========================================
// 2. KONEKSI MQTT SUBSCRIBER & PUBLISHER
// ==========================================
const mqttClient = mqtt.connect(MQTT_BROKER, {
  clientId: 'Backend_AquaSense_' + Math.random().toString(16).slice(2, 8),
  clean: true,
  reconnectPeriod: 3000,
});

mqttClient.on('connect', () => {
  console.log('[MQTT] Terhubung ke Broker:', MQTT_BROKER);
  mqttClient.subscribe([TOPIC_DATA, TOPIC_STATUS], (err) => {
    if (!err) console.log(`[MQTT] Subscribe aktif pada ${TOPIC_DATA} & ${TOPIC_STATUS}`);
  });
});

mqttClient.on('message', async (topic, payload) => {
  const msg = payload.toString();

  // Pantau status ONLINE / OFFLINE dari Last Will ESP32
  if (topic === TOPIC_STATUS) {
    deviceConnection = msg;
    console.log(`[STATUS PERANGKAT] ${deviceConnection}`);
    await rootRef.child('status').set(deviceConnection);
    return;
  }

  // Simpan data telemetri sensor ke Firebase Realtime Database
  if (topic === TOPIC_DATA) {
    try {
      const data = JSON.parse(msg);
      deviceConnection = 'ONLINE';

      const nowMs = Date.now();
      const record = {
        ...data,
        sesi_uji: sesiAktif,
        created_at: new Date(nowMs).toISOString(),
        timestamp: nowMs,
      };
      latestTelemetry = record;

      await Promise.all([
        rootRef.child('status').set('ONLINE'),
        rootRef.child('latest').set(record),
        rootRef.child(`telemetry/sesi_${sesiAktif}`).push(record),
      ]);
    } catch (e) {
      console.error('[MQTT PARSE ERROR]', e.message);
    }
  }
});

// ==========================================
// 3. REST API ENDPOINTS UNTUK FRONTEND
// ==========================================

// A. Ambil data terbaru + status koneksi ESP32
app.get('/api/latest', (req, res) => {
  res.json({
    device_status: deviceConnection,
    sesi_uji: sesiAktif,
    data: latestTelemetry,
  });
});

// B. Ambil riwayat data dari Firebase untuk grafik
app.get('/api/history', async (req, res) => {
  try {
    const sesi = req.query.sesi || sesiAktif;
    const limit = parseInt(req.query.limit) || 100;

    const snapshot = await rootRef
      .child(`telemetry/sesi_${sesi}`)
      .limitToLast(limit)
      .once('value');

    const rows = [];
    snapshot.forEach((child) => {
      rows.push({ id: child.key, ...child.val() });
    });

    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// C. Hitung otomatis perbandingan Lead Time (ETA vs Ambang Statis 80%)
app.get('/api/evaluasi', async (req, res) => {
  try {
    const sesi = req.query.sesi || sesiAktif;
    const snapshot = await rootRef.child(`telemetry/sesi_${sesi}`).once('value');

    const rows = [];
    snapshot.forEach((child) => {
      rows.push(child.val());
    });

    if (rows.length === 0) {
      return res.json({ sesi_uji: Number(sesi), message: 'Belum ada data pada sesi ini' });
    }

    const firstETA = rows.find((r) => r.status_eta !== 'AMAN');
    const firstStatis80 = rows.find((r) => r.kapasitas_persen >= 80.0);
    const maxTinggi = Math.max(...rows.map((r) => r.tinggi_cm));

    let selisihLeadTime = null;
    if (firstETA && firstStatis80) {
      selisihLeadTime = Number((firstStatis80.waktu_uji_s - firstETA.waktu_uji_s).toFixed(2));
    }

    res.json({
      sesi_uji: Number(sesi),
      total_sampel: rows.length,
      tinggi_maks_cm: maxTinggi,
      waktu_trigger_eta_s: firstETA ? firstETA.waktu_uji_s : null,
      status_trigger_eta: firstETA ? firstETA.status_eta : null,
      waktu_trigger_statis_80_s: firstStatis80 ? firstStatis80.waktu_uji_s : null,
      selisih_lead_time_s: selisihLeadTime,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// D. Tombol Reset Ulangan Pengujian -> kirim perintah ke ESP32
app.post('/api/reset', async (req, res) => {
  try {
    sesiAktif += 1;
    latestTelemetry = null;
    await rootRef.child('sesi_aktif').set(sesiAktif);
    await rootRef.child('latest').remove();

    mqttClient.publish(TOPIC_CMD, 'RESET');
    console.log(`[SESI BARU] Memulai Sesi Pengujian #${sesiAktif}`);

    res.json({
      message: `Sesi pengujian di-reset ke Sesi #${sesiAktif}`,
      sesi_uji: sesiAktif,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// E. Download seluruh data Firebase menjadi file CSV
app.get('/api/export-csv', async (req, res) => {
  try {
    const snapshot = await rootRef.child('telemetry').once('value');
    const header = 'id,sesi_uji,created_at,waktu_uji_s,mode_jaringan,hujan,rain_adc,rain_index,rain_category,suhu_c,kelembapan_persen,tinggi_cm,kapasitas_persen,laju_cm_s,eta_detik,status_eta,status_statis_80\n';
    const csvRows = [];

    snapshot.forEach((sesiSnap) => {
      sesiSnap.forEach((itemSnap) => {
        const r = itemSnap.val();
        csvRows.push([
          itemSnap.key, r.sesi_uji, r.created_at, r.waktu_uji_s, r.mode_jaringan, r.hujan,
          r.rain_adc ?? '', r.rain_index ?? '', r.rain_category ?? '',
          r.suhu_c, r.kelembapan_persen, r.tinggi_cm, r.kapasitas_persen,
          r.laju_cm_s, r.eta_detik, r.status_eta, r.status_statis_80,
        ].join(','));
      });
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="hasil_uji_aquasense.csv"');
    res.send(header + csvRows.join('\n'));
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.listen(PORT, () => {
  console.log(`[SERVER] Backend AquaSense berjalan di http://localhost:${PORT}`);
});