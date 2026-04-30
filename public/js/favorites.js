/**
 * Sistema de canciones favoritas usando localStorage
 */

const FAVORITES_KEY = 'truckline_fm_favorites';

/**
 * Obtener todos los favoritos
 */
function getFavorites() {
  const favorites = localStorage.getItem(FAVORITES_KEY);
  return favorites ? JSON.parse(favorites) : [];
}

/**
 * Guardar favoritos
 */
function saveFavorites(favorites) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
}

/**
 * Verificar si una canción está en favoritos
 */
function isFavorited(videoId) {
  return getFavorites().some(fav => fav.videoId === videoId);
}

/**
 * Agregar/remover de favoritos
 */
function toggleFavorite(videoId, title, buttonElement) {
  const favorites = getFavorites();
  const index = favorites.findIndex(fav => fav.videoId === videoId);

  if (index > -1) {
    favorites.splice(index, 1);
    showNotification(`❌ Eliminado de favoritos`, 'warning');
  } else {
    favorites.push({
      videoId,
      title,
      addedAt: new Date().toISOString()
    });
    showNotification(`❤️ Agregado a favoritos!`, 'success');
  }

  saveFavorites(favorites);
  
  if (buttonElement) {
    buttonElement.classList.toggle('favorited');
  }
  
  loadFavorites();
}

/**
 * Cargar y mostrar favoritos
 */
function loadFavorites() {
  const favorites = getFavorites();
  const favoritesContainer = document.getElementById('favoritesContainer');

  if (favorites.length === 0) {
    favoritesContainer.innerHTML = `
      <p class="empty-state">
        <i class="fas fa-bookmark"></i>
        Sin favoritos aún. ¡Agrega canciones a favoritos!
      </p>
    `;
    return;
  }

  favoritesContainer.innerHTML = favorites.map((favorite) => `
    <div class="favorite-item" data-video-id="${favorite.videoId}">
      <span class="favorite-item-title" title="${favorite.title}">${favorite.title}</span>
      <div class="favorite-item-actions">
        <button class="favorite-item-btn play" onclick="playFavorite('${favorite.videoId}', '${favorite.title.replace(/'/g, "\\'")}')
                " title="Reproducir">
          <i class="fas fa-play"></i>
        </button>
        <button class="favorite-item-btn delete" onclick="removeFavorite('${favorite.videoId}')" title="Eliminar de favoritos">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    </div>
  `).join('');
}

/**
 * Reproducir canción favorita
 */
async function playFavorite(videoId, title) {
  // Agregar a la cola
  try {
    const response = await fetch(`${API_BASE}/queue/add`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
        title,
        videoId
      })
    });

    if (response.ok) {
      currentSongVideoId = videoId;
      document.getElementById('currentSongTitle').textContent = title;
      loadVideoPlayer(videoId);
      loadQueue();
      showNotification(`▶️ Reproduciendo: ${title}`, 'success');
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

/**
 * Eliminar de favoritos
 */
function removeFavorite(videoId) {
  const favorites = getFavorites();
  const filtered = favorites.filter(fav => fav.videoId !== videoId);
  saveFavorites(filtered);
  showNotification('Eliminado de favoritos', 'warning');
  loadFavorites();
  loadQueue(); // Actualizar indicadores en la cola
}

// Cargar favoritos al iniciar
document.addEventListener('DOMContentLoaded', loadFavorites);