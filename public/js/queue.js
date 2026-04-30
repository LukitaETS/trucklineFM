/**
 * Funciones para manejar la cola de reproducción
 */

/**
 * Cargar la cola desde el servidor
 */
async function loadQueue() {
  try {
    const response = await fetch(`${API_BASE}/queue`);
    const data = await response.json();
    renderQueue(data.queue, data.currentIndex);
  } catch (error) {
    console.error('Error loading queue:', error);
  }
}

/**
 * Renderizar la cola
 */
function renderQueue(queue, currentIndex) {
  const queueContainer = document.getElementById('queueContainer');
  
  if (!queue || queue.length === 0) {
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
      <div class="queue-item ${isCurrent ? 'current' : ''}" data-song-id="${song.id}">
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
}

/**
 * Reproducir siguiente canción
 */
async function playNext() {
  try {
    const response = await fetch(`${API_BASE}/queue/next`, {
      method: 'POST'
    });

    if (response.ok) {
      const { currentSong, currentIndex } = await response.json();
      if (currentSong) {
        currentSongVideoId = currentSong.videoId;
        document.getElementById('currentSongTitle').textContent = currentSong.title;
        document.getElementById('currentSongStatus').textContent = `Reproduciendo: ${currentSong.title}`;
        loadVideoPlayer(currentSong.videoId);
        await loadQueue();
      }
    }
  } catch (error) {
    console.error('Error:', error);
  }
}