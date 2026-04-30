// Configuración global
const API_BASE = 'http://localhost:3000/api';
let currentSongVideoId = null;
let isPlayerReady = false;
let player;

/**
 * Inicialización de la aplicación
 */
document.addEventListener('DOMContentLoaded', () => {
  initializeEventListeners();
  loadQueue();
  loadFavorites();
});

/**
 * Configurar listeners de eventos
 */
function initializeEventListeners() {
  const urlInput = document.getElementById('urlInput');
  const addBtn = document.getElementById('addBtn');
  const playPauseBtn = document.getElementById('playPauseBtn');
  const nextBtn = document.getElementById('nextBtn');
  const prevBtn = document.getElementById('prevBtn');
  const stopBtn = document.getElementById('stopBtn');

  addBtn.addEventListener('click', handleAddSong);
  urlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleAddSong();
  });

  playPauseBtn.addEventListener('click', togglePlayPause);
  nextBtn.addEventListener('click', playNext);
  prevBtn.addEventListener('click', playPrevious);
  stopBtn.addEventListener('click', stopPlayback);
}

/**
 * Manejar agregar canción
 */
async function handleAddSong() {
  const urlInput = document.getElementById('urlInput');
  const url = urlInput.value.trim();

  if (!url) {
    showNotification('Por favor pega un enlace de YouTube', 'warning');
    return;
  }

  try {
    // Validar URL
    const validateResponse = await fetch(`${API_BASE}/validate-youtube?url=${encodeURIComponent(url)}`);
    
    if (!validateResponse.ok) {
      const error = await validateResponse.json();
      showNotification(error.error || 'URL no válida', 'error');
      return;
    }

    const { videoId } = await validateResponse.json();

    // Obtener título del video
    const title = await getYouTubeVideoTitle(videoId);

    // Agregar a cola
    const response = await fetch(`${API_BASE}/queue/add`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
        title: title || 'Canción sin título',
        videoId
      })
    });

    if (!response.ok) {
      const error = await response.json();
      showNotification(error.error || 'Error al agregar canción', 'error');
      return;
    }

    const result = await response.json();
    showNotification(`✅ "${result.song.title}" agregada a la cola!`, 'success');
    urlInput.value = '';
    
    loadQueue();
  } catch (error) {
    console.error('Error:', error);
    showNotification('Error al procesar la canción', 'error');
  }
}

/**
 * Obtener título del video de YouTube
 */
async function getYouTubeVideoTitle(videoId) {
  try {
    // Usar la API de oEmbed de YouTube (no requiere clave)
    const response = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
    const data = await response.json();
    return data.title;
  } catch (error) {
    console.error('Error obteniendo título:', error);
    return null;
  }
}

/**
 * Cargar y mostrar la cola
 */
async function loadQueue() {
  try {
    const response = await fetch(`${API_BASE}/queue`);
    const { queue, currentIndex, currentSong } = await response.json();

    const queueContainer = document.getElementById('queueContainer');
    
    if (queue.length === 0) {
      queueContainer.innerHTML = `
        <p class="empty-state">
          <i class="fas fa-music"></i>
          La cola está vacía. ¡Agrega una canción!
        </p>
      `;
      return;
    }

    queueContainer.innerHTML = queue.map((song, index) => {
      const isCurrent = index === currentIndex;
      const isInFavorites = isFavorited(song.videoId);
      
      return `
        <div class="queue-item ${isCurrent ? 'current' : ''}">
          <div class="queue-item-content">
            <span class="queue-item-number">${index + 1}</span>
            <span class="queue-item-title" title="${song.title}">${song.title}</span>
          </div>
          <div class="queue-item-actions">
            <button class="queue-item-btn play" onclick="playFromQueue(${song.id})" title="Reproducir">
              <i class="fas fa-play"></i>
            </button>
            <button class="queue-item-btn favorite ${isInFavorites ? 'favorited' : ''}" 
                    onclick="toggleFavorite('${song.videoId}', '${song.title.replace(/'/g, "\\'")}', this)" 
                    title="Agregar a favoritos">
              <i class="fas fa-heart"></i>
            </button>
            <button class="queue-item-btn delete" onclick="removeFromQueue(${song.id})" title="Eliminar">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Cargar canción actual
    if (currentSong) {
      currentSongVideoId = currentSong.videoId;
      document.getElementById('currentSongTitle').textContent = currentSong.title;
      document.getElementById('currentSongStatus').textContent = `🔊 Reproduciendo ahora...`;
      loadVideoPlayer(currentSong.videoId);
    }
  } catch (error) {
    console.error('Error cargando cola:', error);
  }
}

/**
 * Eliminar canción de la cola
 */
async function removeFromQueue(id) {
  try {
    const response = await fetch(`${API_BASE}/queue/${id}`, {
      method: 'DELETE'
    });

    if (response.ok) {
      showNotification('Canción eliminada de la cola', 'success');
      loadQueue();
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

/**
 * Reproducir desde la cola
 */
async function playFromQueue(id) {
  try {
    const response = await fetch(`${API_BASE}/queue`);
    const { queue } = await response.json();
    
    const song = queue.find(s => s.id === id);
    if (song) {
      currentSongVideoId = song.videoId;
      document.getElementById('currentSongTitle').textContent = song.title;
      loadVideoPlayer(song.videoId);
      loadQueue();
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

/**
 * Siguiente canción
 */
async function playNext() {
  try {
    const response = await fetch(`${API_BASE}/queue/next`, {
      method: 'POST'
    });

    if (response.ok) {
      const { currentSong } = await response.json();
      if (currentSong) {
        currentSongVideoId = currentSong.videoId;
        document.getElementById('currentSongTitle').textContent = currentSong.title;
        loadVideoPlayer(currentSong.videoId);
        loadQueue();
      }
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

/**
 * Canción anterior
 */
function playPrevious() {
  showNotification('Función anterior no disponible en esta versión', 'warning');
}

/**
 * Alternar reproducción
 */
function togglePlayPause() {
  if (!isPlayerReady) return;

  const playPauseBtn = document.getElementById('playPauseBtn');
  const state = player.getPlayerState();

  if (state === YT.PlayerState.PLAYING) {
    player.pauseVideo();
    playPauseBtn.classList.remove('playing');
  } else {
    player.playVideo();
    playPauseBtn.classList.add('playing');
  }
}

/**
 * Detener reproducción
 */
function stopPlayback() {
  if (!isPlayerReady) return;
  player.stopVideo();
  document.getElementById('playPauseBtn').classList.remove('playing');
}

/**
 * Mostrar notificación
 */
function showNotification(message, type = 'success') {
  const notification = document.getElementById('notification');
  notification.textContent = message;
  notification.className = `notification ${type} show`;

  setTimeout(() => {
    notification.classList.remove('show');
  }, 3000);
}

// Exportar funciones para acceso global
window.removeFromQueue = removeFromQueue;
window.playFromQueue = playFromQueue;
window.playNext = playNext;
window.playPrevious = playPrevious;
window.togglePlayPause = togglePlayPause;
window.stopPlayback = stopPlayback;
window.showNotification = showNotification;