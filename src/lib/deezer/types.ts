export interface DeezerSearchResponse {
  data: DeezerArtistResult[]
  total: number
  next?: string
}

export interface DeezerArtistResult {
  id: number
  name: string
  picture_medium: string
  picture_xl: string
  nb_album: number
  nb_fan: number
  type: 'artist'
}

export interface DeezerDiscographyResponse {
  data: DeezerAlbumResult[]
  total: number
  next?: string
}

export interface DeezerAlbumResult {
  id: number
  title: string
  cover_small?: string
  cover_medium: string
  cover_xl: string
  release_date: string
  record_type: string
  nb_tracks: number
  type: 'album'
  original_release_year?: number | null
  original_release_date?: string | null
}

export interface DeezerGenresResponse {
  data: DeezerGenreResult[]
}

export interface DeezerGenreResult {
  id: number
  name: string
  picture_xl: string
  type: 'genre'
}

export interface DeezerTracksResponse {
  data: DeezerTrackResult[]
  total?: number
  next?: string
}

export interface DeezerTrackResult {
  id: number
  title: string
  duration: number
  disk_number: number
  track_position: number
  preview?: string
  isrc?: string
  contributors: {
    id: number
    name: string
    role: string
  }[]
  type: 'track'
}
