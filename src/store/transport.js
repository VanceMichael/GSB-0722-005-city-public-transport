import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useTransportStore = defineStore('transport', () => {
  const favorites = ref(JSON.parse(localStorage.getItem('favorites') || '[]'))
  const history = ref(JSON.parse(localStorage.getItem('history') || '[]'))

  const addFavorite = (item) => {
    const exists = favorites.value.find(f => f.id === item.id && f.type === item.type)
    if (!exists) {
      favorites.value.unshift(item)
      localStorage.setItem('favorites', JSON.stringify(favorites.value))
      return true
    }
    return false
  }

  const removeFavorite = (id, type) => {
    const index = favorites.value.findIndex(f => f.id === id && f.type === type)
    if (index > -1) {
      favorites.value.splice(index, 1)
      localStorage.setItem('favorites', JSON.stringify(favorites.value))
    }
  }

  const isFavorite = (id, type) => {
    return favorites.value.some(f => f.id === id && f.type === type)
  }

  const addHistory = (item) => {
    const exists = history.value.findIndex(h => h.query === item.query && h.type === item.type)
    if (exists > -1) {
      history.value.splice(exists, 1)
    }
    history.value.unshift(item)
    if (history.value.length > 20) {
      history.value = history.value.slice(0, 20)
    }
    localStorage.setItem('history', JSON.stringify(history.value))
  }

  const clearHistory = () => {
    history.value = []
    localStorage.removeItem('history')
  }

  return {
    favorites,
    history,
    addFavorite,
    removeFavorite,
    isFavorite,
    addHistory,
    clearHistory
  }
})
