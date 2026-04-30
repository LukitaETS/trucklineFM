const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Almacenamiento en memoria (simulado)
let queue = [];
let currentIndex = -1;
let isPlaying = false;

// Rutas API

/**
 * GET /api/queue
 * Retorna la cola actual de canciones
 */
app.get('/api/queue', (req, res) => {
  res.json({
    queue,
    currentIndex,
    isPlaying,
    currentSong: currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null
  });
});

/**
 * POST /api/queue/add
 * Agrega una canción a la cola
 * Body: { youtubeUrl, title, videoId }
 */
app.post('/api/queue/add', (req, res) => {
  const { youtubeUrl, title, videoId } = req.body;

  // Validar que no sea un duplicado
  const isDuplicate = queue.some(song => song.videoId === videoId);
  if (isDuplicate) {
    return res.status(400).json({ error: 'La canción ya está en la cola' });
  }

  const song = {
    id: Date.now(),
    youtubeUrl,
    title,
    videoId,
    addedAt: new Date(),
    addedBy: 'Usuario'
  };

  queue.push(song);

  // Si es la primera canción, iniciar reproducción
  if (queue.length === 1) {
    currentIndex = 0;
    isPlaying = true;
  }

  res.status(201).json({
    message: 'Canción agregada a la cola',
    song,
    queueLength: queue.length
  });
});

/**
 * DELETE /api/queue/:id
 * Elimina una canción de la cola
 */
app.delete('/api/queue/:id', (req, res) => {
  const { id } = req.params;
  const index = queue.findIndex(song => song.id === parseInt(id));

  if (index === -1) {
    return res.status(404).json({ error: 'Canción no encontrada' });
  }

  queue.splice(index, 1);

  // Ajustar currentIndex si es necesario
  if (index === currentIndex) {
    currentIndex = Math.min(currentIndex, queue.length - 1);
  } else if (index < currentIndex) {
    currentIndex--;
  }

  res.json({ message: 'Canción eliminada', queueLength: queue.length });
});

/**
 * POST /api/queue/next
 * Avanza a la siguiente canción
 */
app.post('/api/queue/next', (req, res) => {
  if (queue.length === 0) {
    return res.status(400).json({ error: 'La cola está vacía' });
  }

  currentIndex = (currentIndex + 1) % queue.length;
  res.json({
    message: 'Siguiente canción',
    currentSong: queue[currentIndex],
    currentIndex
  });
});

/**
 * GET /api/favorites
 * Retorna las canciones favoritas (desde localStorage del cliente)
 */
app.get('/api/favorites', (req, res) => {
  res.json({ message: 'Los favoritos se manejan en el cliente con localStorage' });
});

/**
 * GET /api/validate-youtube
 * Valida y extrae información de un enlace de YouTube
 * Query: ?url=<youtube_url>
 */
app.get('/api/validate-youtube', (req, res) => {
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({ error: 'URL no proporcionada' });
  }

  // Expresiones regulares para detectar URLs de YouTube
  const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube|youtu|youtube-nocookie)\.(com|be)\/.*$/;
  
  if (!youtubeRegex.test(url)) {
    return res.status(400).json({ error: 'No es una URL válida de YouTube' });
  }

  // Extraer video ID
  let videoId = null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
    /youtube\.com\/embed\/([^&\n?#]+)/,
    /youtube\.com\/v\/([^&\n?#]+)/
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      videoId = match[1];
      break;
    }
  }

  if (!videoId) {
    return res.status(400).json({ error: 'No se pudo extraer el ID del video' });
  }

  res.json({
    valid: true,
    videoId,
    url: `https://www.youtube.com/watch?v=${videoId}`
  });
});

/**
 * Manejo de rutas no encontradas
 */
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🎵 Truckline FM está en vivo en http://localhost:${PORT}`);
  console.log(`📻 ¡Abre tu navegador y comienza a disfrutar!`);
});