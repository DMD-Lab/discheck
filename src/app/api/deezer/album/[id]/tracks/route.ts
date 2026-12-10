import { NextRequest, NextResponse } from 'next/server'
import { getAlbum, getAlbumTracks } from '@/lib/deezer/api'
import { supabaseAdmin } from '@/lib/supabase/admin'
import type { DeezerTrackResult } from '@/lib/deezer/types'

function sortTracks(tracks: DeezerTrackResult[]): DeezerTrackResult[] {
  return [...tracks].sort((a, b) =>
    (a.disk_number - b.disk_number) || (a.track_position - b.track_position)
  )
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const albumId = Number(id)

  const { data: cached } = await supabaseAdmin
    .from('cached_tracks')
    .select('track_data')
    .eq('album_deezer_id', albumId)

  if (cached && cached.length > 0) {
    return NextResponse.json({ data: sortTracks(cached.map(r => r.track_data as DeezerTrackResult)) })
  }

  const fresh = await getAlbumTracks(albumId)

  if (fresh.data?.length) {
    fresh.data = sortTracks(fresh.data)
    let releaseDate: string | null = null
    try {
      releaseDate = (await getAlbum(albumId)).release_date
    } catch {}
    const today = new Date().toISOString().slice(0, 10)
    if (releaseDate && releaseDate <= today) {
      await supabaseAdmin
        .from('cached_tracks')
        .insert(
          fresh.data.map(track => ({
            album_deezer_id: albumId,
            track_deezer_id: track.id,
            track_data: track,
            isrc: track.isrc ?? null,
          }))
        )

      const { data: albumRow } = await supabaseAdmin
        .from('cached_albums')
        .select('artist_deezer_id')
        .eq('album_deezer_id', albumId)
        .maybeSingle()

      if (albumRow?.artist_deezer_id) {
        await supabaseAdmin.rpc('link_canonical_tracks', { p_artist_id: albumRow.artist_deezer_id })
      }
    }
  }

  return NextResponse.json(fresh)
}