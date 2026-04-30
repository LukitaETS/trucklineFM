let player;
let isPlayerReady = false;

/**
 * Crear instancia del reproductor de YouTube
 */
function onYouTubeIframeAPIReady() {
  player = new YT.Player('player', {
    height: '100%',
    width: '100%',
    videoId: 'jNQXAC9IVRw', // Video de prueba
    events: {
      'onReady': onPlayerReady,
      'onStateChange': onPlayerStateChange,
      'onError': onPlayerError
    },
    playerVars: {
      controls: 1,
      modestbranding: 1,
      rel: 0,
      showinfo: 0,
      fs: 1,
      playsinline: 1
    }
  });
}

/**
 * Cuando el reproductor está listo
 */
function onPlayerReady(event) {
  console.log('🎵 Reproductor de YouTube listo');
  isPlayerReady = true;
  window.isPlayerReady = true;
  window.player = player;
}

/**
 * Cambios de estado del reproductor
 */
function onPlayerStateChange(event) {
  const playPauseBtn = document.getElementById('playPauseBtn');
  
  switch(event.data) {
    case YT.PlayerState.PLAYING:
      console.log('▶️ Reproduciendo');
      playPauseBtn.classList.add('playing');
      playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
      updateProgress();
      break;
    case YT.PlayerState.PAUSED:
      console.log('⏸️ Pausado');
      playPauseBtn.classList.remove('playing');
      playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
      break;
    case YT.PlayerState.ENDED:
      console.log('⏹️ Finalizado');
      playNext();
      break;
    case YT.PlayerState.BUFFERING:
      console.log('⏳ Cargando...');
      break;
    case YT.PlayerState.CUED:
      console.log('✓ Listo para reproducir');
      break;
  }
}

/**
 * Errores del reproductor
 */
function onPlayerError(event) {
  console.error('❌ Error en el reproductor:', event.data);
  
  const errorMessages = {
    2: 'Parámetro inválido',
    5: 'Error HTML5 player',
    100: 'Video no encontrado',
    101: 'Video no permitido',
    150: 'Same as 100'
  };
  
  showNotification(`Error: ${errorMessages[event.data] || 'Error desconocido'}`, 'error');
}

/**
 * Cargar video en el reproductor
 */
function loadVideoPlayer(videoId) {
  if (isPlayerReady && player) {
    player.cueVideoById({
      videoId: videoId,
      startSeconds: 0,
      endSeconds: 0
    });
    player.playVideo();
  }
}

/**
 * Actualizar barra de progreso
 */
function updateProgress() {
  if (!isPlayerReady || !player) return;

  const currentTime = player.getCurrentTime();
  const duration = player.getDuration();

  if (duration > 0) {
    const progressPercent = (currentTime / duration) * 100;
    document.getElementById('progress').style.width = progressPercent + '%';
    document.getElementById('currentTime').textContent = formatTime(currentTime);
    document.getElementById('duration').textContent = formatTime(duration);
  }

  if (player.getPlayerState() === YT.PlayerState.PLAYING) {
    setTimeout(updateProgress, 500);
  }
}

/**
 * Formatear tiempo en MM:SS
 */
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Permitir clic en barra de progreso
document.addEventListener('DOMContentLoaded', () => {
  const progressBar = document.querySelector('.progress-bar');
  if (progressBar) {
    progressBar.addEventListener('click', (e) => {
      if (!isPlayerReady || !player) return;
      
      const rect = progressBar.getBoundingClientRect();
      const percent = (e.clientX - rect.left) / rect.width;
      const duration = player.getDuration();
      player.seekTo(percent * duration);
    });
  }
});