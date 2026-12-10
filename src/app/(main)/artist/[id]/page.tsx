'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams } from 'next/navigation'
import Image from 'next/image'
import { Music2, CheckCircle2, Headphones, Percent, Search, X } from 'lucide-react'
import StatCard from '@/components/ui/StatCard'
import { textStyles } from '@/components/ui/text-styles'
import type { DeezerArtistResult, DeezerAlbumResult } from '@/lib/deezer/types'
import ReleaseRow from '@/components/artist/ReleaseRow'
import Panel from '@/components/ui/panel'
import AlbumDetail from '@/components/layout/album-detail'
import { createClient } from '@/lib/supabase/client'
import DischecLoader from '@/components/ui/DischecLoader'
import { useFavorites } from '@/context/FavoritesContext'

type Filter = 'all' | 'album' | 'ep' | 'single'

export default function ArtistPage() {
  const { id } = useParams<{ id: string }>()
  const { updateFavorite } = useFavorites()
  const [artist, setArtist] = useState<DeezerArtistResult | null>(null)
  const [albums, setAlbums] = useState<DeezerAlbumResult[]>([])
  const [loading, setLoadingArtist] = useState(true)
  const [selectedAlbum, setSelectedAlbum] = useState<DeezerAlbumResult | null>(null)
  const [listenedIds, setListenedIds] = useState<Set<number>>(new Set())
  const [ratingMap, setRatingMap] = useState<Map<number, number>>(new Map())
  const [albumRatingMap, setAlbumRatingMap] = useState<Map<number, number>>(new Map())
  const [albumUserDateMap, setAlbumUserDateMap] = useState<Map<number, string>>(new Map())
  const [albumTracksMap, setAlbumTracksMap] = useState<Map<number, number[]>>(new Map())
  const [activeFilter, setActiveFilter] = useState<Filter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [listenedDateMap, setListenedDateMap] = useState<Map<number, { userDate: string | null; checkDate: string }>>(new Map())
  const [canonicalGroupMap, setCanonicalGroupMap] = useState<Map<number, number[]>>(new Map())
  const [trackAlbumIdMap, setTrackAlbumIdMap] = useState<Map<number, number>>(new Map())
  const loadedListenStateRef = useRef<Set<number>>(new Set())

  function expandGroups(ids: number[]): number[] {
    return [...new Set(ids.flatMap(id => canonicalGroupMap.get(id) ?? [id]))]
  }

  useEffect(() => {
    Promise.all([
      fetch(`/api/deezer/artist/${id}`).then(r => r.json()),
      fetch(`/api/deezer/artist/${id}/albums`).then(r => r.json()),
    ]).then(([artistData, albumsData]) => {
      const getYear = (a: DeezerAlbumResult) =>
        a.original_release_year ?? new Date(a.release_date).getFullYear()
      const sorted = (albumsData.data ?? []).sort((a: DeezerAlbumResult, b: DeezerAlbumResult) => {
        const yearDiff = getYear(b) - getYear(a)
        return yearDiff !== 0 ? yearDiff : b.release_date.localeCompare(a.release_date)
      })
      setArtist(artistData)
      if (artistData?.id) updateFavorite(artistData)
      setAlbums(sorted)
      setLoadingArtist(false)
    })
  }, [id, updateFavorite])

  useEffect(() => {
    if (albums.length === 0) return
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      const albumIds = albums.map(a => a.id)

      // avoid postgrest's 1000-row cap
      const { data: tracks } = await supabase
        .from('cached_tracks')
        .select('track_deezer_id, album_deezer_id, canonical_track_id')
        .in('album_deezer_id', albumIds)
      const trackIds = tracks && tracks.length > 0 ? tracks.map(t => t.track_deezer_id) : [-1]

      const [listens, trackRatings, albumRatings] = await Promise.all([
        supabase.from('listened_tracks').select('track_deezer_id, listened_at, listened_at_user').eq('user_id', user.id).in('track_deezer_id', trackIds),
        supabase.from('track_ratings').select('track_deezer_id, rating').eq('user_id', user.id).in('track_deezer_id', trackIds),
        supabase.from('album_ratings').select('album_deezer_id, rating, listened_at_user').eq('user_id', user.id).in('album_deezer_id', albumIds),
      ])

      if (listens.data) {
        setListenedIds(new Set(listens.data.map(r => r.track_deezer_id)))
        setListenedDateMap(new Map(listens.data.map(r => {
          const row = r as { track_deezer_id: number; listened_at: string; listened_at_user: string | null }
          return [row.track_deezer_id, { userDate: row.listened_at_user ?? null, checkDate: row.listened_at }]
        })))
      }
      if (trackRatings.data) setRatingMap(new Map(trackRatings.data.map(r => [r.track_deezer_id, r.rating])))
      if (albumRatings.data) {
        const rows = albumRatings.data as Array<{ album_deezer_id: number; rating: number | null; listened_at_user: string | null }>
        setAlbumRatingMap(new Map(rows.filter(r => r.rating != null).map(r => [r.album_deezer_id, r.rating!])))
        setAlbumUserDateMap(new Map(rows.filter(r => r.listened_at_user != null).map(r => [r.album_deezer_id, r.listened_at_user!])))
      }
      if (tracks) {
        const map = new Map<number, number[]>()
        const idMap = new Map<number, number>()
        const byCanonical = new Map<number, number[]>()
        tracks.forEach(r => {
          const list = map.get(r.album_deezer_id) ?? []
          list.push(r.track_deezer_id)
          map.set(r.album_deezer_id, list)
          idMap.set(r.track_deezer_id, r.album_deezer_id)

          const key = r.canonical_track_id ?? r.track_deezer_id
          byCanonical.set(key, [...(byCanonical.get(key) ?? []), r.track_deezer_id])
        })
        setAlbumTracksMap(map)
        setTrackAlbumIdMap(idMap)
        loadedListenStateRef.current = new Set(map.keys())

        const groupMap = new Map<number, number[]>()
        byCanonical.forEach(members => {
          if (members.length > 1) members.forEach(mid => groupMap.set(mid, members))
        })
        setCanonicalGroupMap(groupMap)
      }
    })
  }, [albums])

  async function handleToggleTrack(trackId: number) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const group = canonicalGroupMap.get(trackId) ?? [trackId]
    const isListened = listenedIds.has(trackId)
    if (isListened) {
      await supabase.from('listened_tracks').delete().eq('user_id', user.id).in('track_deezer_id', group)
      setListenedIds(prev => { const next = new Set(prev); group.forEach(id => next.delete(id)); return next })
      setListenedDateMap(prev => { const next = new Map(prev); group.forEach(id => next.delete(id)); return next })
    } else {
      const now = new Date().toISOString()
      await supabase.from('listened_tracks').upsert(
        group.map(id => ({
          user_id: user.id,
          track_deezer_id: id,
          album_deezer_id: trackAlbumIdMap.get(id) ?? (id === trackId ? selectedAlbum?.id : undefined) ?? null,
        })),
        { onConflict: 'user_id,track_deezer_id' }
      )
      setListenedIds(prev => { const next = new Set(prev); group.forEach(id => next.add(id)); return next })
      setListenedDateMap(prev => { const next = new Map(prev); group.forEach(id => next.set(id, { userDate: null, checkDate: now })); return next })
    }
  }

  async function handleRateTrack(trackId: number, rating: number) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const group = canonicalGroupMap.get(trackId) ?? [trackId]
    await supabase.from('track_ratings').upsert(
      group.map(id => ({ user_id: user.id, track_deezer_id: id, rating })),
      { onConflict: 'user_id,track_deezer_id' }
    )
    setRatingMap(prev => { const next = new Map(prev); group.forEach(id => next.set(id, rating)); return next })
  }

  async function handleRateAlbum(albumId: number, rating: number) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('album_ratings').upsert(
      { user_id: user.id, album_deezer_id: albumId, rating },
      { onConflict: 'user_id,album_deezer_id' }
    )
    setAlbumRatingMap(prev => new Map(prev).set(albumId, rating))
  }

  async function handleRemoveTrackRating(trackId: number) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const group = canonicalGroupMap.get(trackId) ?? [trackId]
    await supabase.from('track_ratings').delete().eq('user_id', user.id).in('track_deezer_id', group)
    setRatingMap(prev => { const next = new Map(prev); group.forEach(id => next.delete(id)); return next })
  }

  async function handleRemoveAlbumRating(albumId: number) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('album_ratings')
      .update({ rating: null } as never)
      .eq('user_id', user.id)
      .eq('album_deezer_id', albumId)
    setAlbumRatingMap(prev => { const next = new Map(prev); next.delete(albumId); return next })
  }

  const handleTracksLoaded = useCallback((albumId: number, trackIds: number[]) => {
    setAlbumTracksMap(prev => new Map(prev).set(albumId, trackIds))
    setTrackAlbumIdMap(prev => { const next = new Map(prev); trackIds.forEach(id => next.set(id, albumId)); return next })

    if (loadedListenStateRef.current.has(albumId) || trackIds.length === 0) return
    loadedListenStateRef.current.add(albumId)

    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return

      const { data: linked } = await supabase
        .from('cached_tracks')
        .select('track_deezer_id, canonical_track_id')
        .in('track_deezer_id', trackIds)

      const canonicalIds = [...new Set((linked ?? []).map(r => r.canonical_track_id ?? r.track_deezer_id))]
      const idList = canonicalIds.join(',')
      const { data: groupRows } = canonicalIds.length > 0
        ? await supabase
            .from('cached_tracks')
            .select('track_deezer_id, album_deezer_id, canonical_track_id')
            .or(`track_deezer_id.in.(${idList}),canonical_track_id.in.(${idList})`)
        : { data: [] as { track_deezer_id: number; album_deezer_id: number; canonical_track_id: number | null }[] }

      const allIds = [...new Set([...trackIds, ...(groupRows ?? []).map(r => r.track_deezer_id)])]

      const [listens, trackRatings] = await Promise.all([
        supabase.from('listened_tracks').select('track_deezer_id, listened_at, listened_at_user').eq('user_id', user.id).in('track_deezer_id', allIds),
        supabase.from('track_ratings').select('track_deezer_id, rating').eq('user_id', user.id).in('track_deezer_id', allIds),
      ])

      if (listens.data?.length) {
        setListenedIds(prev => { const next = new Set(prev); listens.data!.forEach(r => next.add(r.track_deezer_id)); return next })
        setListenedDateMap(prev => {
          const next = new Map(prev)
          listens.data!.forEach(r => next.set(r.track_deezer_id, { userDate: r.listened_at_user ?? null, checkDate: r.listened_at }))
          return next
        })
      }
      if (trackRatings.data?.length) {
        setRatingMap(prev => { const next = new Map(prev); trackRatings.data!.forEach(r => next.set(r.track_deezer_id, r.rating)); return next })
      }

      if (groupRows?.length) {
        setTrackAlbumIdMap(prev => { const next = new Map(prev); groupRows.forEach(r => next.set(r.track_deezer_id, r.album_deezer_id)); return next })

        const byCanonical = new Map<number, number[]>()
        groupRows.forEach(r => {
          const key = r.canonical_track_id ?? r.track_deezer_id
          byCanonical.set(key, [...(byCanonical.get(key) ?? []), r.track_deezer_id])
        })
        setCanonicalGroupMap(prev => {
          const next = new Map(prev)
          byCanonical.forEach(members => { if (members.length > 1) members.forEach(id => next.set(id, members)) })
          return next
        })
      }
    })
  }, [])

  async function handleCheckAll(trackIds: number[]) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const expanded = expandGroups(trackIds)
    const unlistened = expanded.filter(id => !listenedIds.has(id))
    if (unlistened.length === 0) return
    const now = new Date().toISOString()
    await supabase.from('listened_tracks').upsert(
      unlistened.map(id => ({ user_id: user.id, track_deezer_id: id, album_deezer_id: trackAlbumIdMap.get(id) ?? selectedAlbum?.id ?? null })),
      { onConflict: 'user_id,track_deezer_id' }
    )
    setListenedIds(prev => new Set([...prev, ...unlistened]))
    setListenedDateMap(prev => {
      const next = new Map(prev)
      unlistened.forEach(id => next.set(id, { userDate: null, checkDate: now }))
      return next
    })
  }

  async function handleUncheckAll(trackIds: number[]) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const expanded = expandGroups(trackIds)
    await supabase.from('listened_tracks')
      .delete()
      .eq('user_id', user.id)
      .in('track_deezer_id', expanded)
    setListenedIds(prev => {
      const next = new Set(prev)
      expanded.forEach(id => next.delete(id))
      return next
    })
    setListenedDateMap(prev => {
      const next = new Map(prev)
      expanded.forEach(id => next.delete(id))
      return next
    })
  }

  async function handleSetTrackDate(trackId: number, date: string | null) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const group = canonicalGroupMap.get(trackId) ?? [trackId]

    await supabase.from('listened_tracks')
      .update({ listened_at_user: date } as never)
      .eq('user_id', user.id)
      .in('track_deezer_id', group)

    // fallback to album date (contexte de la sortie de trackId, propagé au groupe)
    if (date === null) {
      const albumId = [...albumTracksMap.entries()].find(([, ids]) => ids.includes(trackId))?.[0]
      const albumDate = albumId ? albumUserDateMap.get(albumId) : undefined
      if (albumDate) {
        await supabase.from('listened_tracks')
          .update({ listened_at: albumDate } as never)
          .eq('user_id', user.id)
          .in('track_deezer_id', group)
        setListenedDateMap(prev => {
          const next = new Map(prev)
          group.forEach(id => {
            const existing = next.get(id)
            if (existing) next.set(id, { ...existing, userDate: null, checkDate: albumDate })
          })
          return next
        })
        return
      }
    }

    setListenedDateMap(prev => {
      const next = new Map(prev)
      group.forEach(id => {
        const existing = next.get(id)
        if (existing) next.set(id, { ...existing, userDate: date })
      })
      return next
    })
  }

  async function handleSetSingleDate(albumId: number, mainTrackId: number, date: string | null) {
    await handleSetTrackDate(mainTrackId, date)

    if (!date) return
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const trackIds = (albumTracksMap.get(albumId) ?? []).filter(id => id !== mainTrackId)
    const unprotected = expandGroups(trackIds.filter(id => listenedIds.has(id) && !listenedDateMap.get(id)?.userDate))
    if (unprotected.length > 0) {
      await supabase.from('listened_tracks')
        .update({ listened_at: date } as never)
        .eq('user_id', user.id)
        .in('track_deezer_id', unprotected)
      setListenedDateMap(prev => {
        const next = new Map(prev)
        unprotected.forEach(id => {
          const existing = next.get(id)
          if (existing) next.set(id, { ...existing, checkDate: date })
        })
        return next
      })
    }
  }

  async function handleSetAlbumDate(albumId: number, date: string | null) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('album_ratings').upsert(
      { user_id: user.id, album_deezer_id: albumId, listened_at_user: date } as never,
      { onConflict: 'user_id,album_deezer_id' }
    )
    setAlbumUserDateMap(prev => {
      const next = new Map(prev)
      if (date) next.set(albumId, date)
      else next.delete(albumId)
      return next
    })

    // push date to tracks
    if (date) {
      const trackIds = albumTracksMap.get(albumId) ?? []
      const unprotected = expandGroups(trackIds.filter(id => listenedIds.has(id) && !listenedDateMap.get(id)?.userDate))
      if (unprotected.length > 0) {
        await supabase.from('listened_tracks')
          .update({ listened_at: date } as never)
          .eq('user_id', user.id)
          .in('track_deezer_id', unprotected)
        setListenedDateMap(prev => {
          const next = new Map(prev)
          unprotected.forEach(id => {
            const existing = next.get(id)
            if (existing) next.set(id, { ...existing, checkDate: date })
          })
          return next
        })
      }
    }
  }

  // rating requires full listen
  const fullyListenedAlbumIds = new Set<number>()
  albumTracksMap.forEach((tracks, albumId) => {
    if (tracks.length > 0 && tracks.every(tid => listenedIds.has(tid))) fullyListenedAlbumIds.add(albumId)
  })

  let terminées = 0
  let enCours = 0
  albums.forEach(album => {
    const tracks = albumTracksMap.get(album.id) ?? []
    if (tracks.length === 0) return
    if (fullyListenedAlbumIds.has(album.id)) terminées++
    else if (tracks.some(tid => listenedIds.has(tid))) enCours++
  })
  const listenedCanonicalKeys = new Set<number>()
  albumTracksMap.forEach(tracks => {
    tracks.forEach(tid => {
      if (listenedIds.has(tid)) listenedCanonicalKeys.add(canonicalGroupMap.get(tid)?.[0] ?? tid)
    })
  })
  const tracksEcoutes = listenedCanonicalKeys.size
  const progressed = terminées + enCours
  const rawPct = albums.length > 0 ? Math.round((progressed / albums.length) * 100) : 0
  const stats = { terminées, enCours, tracksEcoutes, pct: progressed > 0 ? Math.max(1, rawPct) : 0 }


  const trackAvgMap = new Map<number, number>()
  fullyListenedAlbumIds.forEach(albumId => {
    const tracks = albumTracksMap.get(albumId)!
    if (!tracks.every(tid => ratingMap.has(tid))) return
    const avg = tracks.reduce((sum, tid) => sum + (ratingMap.get(tid) ?? 0), 0) / tracks.length
    trackAvgMap.set(albumId, Math.round(avg * 10) / 10)
  })

  const selectedAlbumTracks = selectedAlbum ? albumTracksMap.get(selectedAlbum.id) : undefined
  const selectedAlbumProgress = selectedAlbumTracks && selectedAlbumTracks.length > 0
    ? selectedAlbumTracks.filter(id => listenedIds.has(id)).length / selectedAlbumTracks.length
    : 0

  const filteredAlbums = albums
    .filter(a => activeFilter === 'all' || a.record_type === activeFilter)
    .filter(a => !searchQuery.trim() || a.title.toLowerCase().includes(searchQuery.toLowerCase()))

  const yearMap = new Map<string, DeezerAlbumResult[]>()
  filteredAlbums.forEach(album => {
    const year = String(album.original_release_year ?? album.release_date?.slice(0, 4) ?? '—')
    const list = yearMap.get(year) ?? []
    list.push(album)
    yearMap.set(year, list)
  })
  const groupedByYear = Array.from(yearMap.entries()).map(([year, releases]) => ({ year, releases }))

  if (loading) {
    return (
      <div className="relative">
      <div className="max-w-5xl mx-auto w-full px-4 py-6 md:px-8 lg:px-16 lg:py-12">
        <div className="flex items-center gap-4 md:gap-6 mb-6">
          <div className="w-20 h-20 md:w-28 md:h-28 rounded-lg bg-bg-tertiary animate-pulse flex-shrink-0" />
          <div className="flex-1 min-h-[75px] md:min-h-[120px] flex flex-col justify-center">
            <div className="h-8 md:h-12 w-48 md:w-64 bg-bg-tertiary rounded-lg animate-pulse" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-px bg-border rounded-xl overflow-hidden border border-border mb-6 lg:flex lg:gap-0 lg:bg-bg-secondary/50 lg:divide-x lg:divide-border">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 bg-bg-secondary lg:bg-transparent">
              <div className="w-5 h-5 rounded-full bg-bg-tertiary animate-pulse flex-shrink-0" />
              <div className="w-24 flex-shrink-0 flex flex-col items-center gap-1">
                <div className="h-4 w-8 bg-bg-tertiary rounded animate-pulse" />
                <div className="h-2.5 w-14 bg-bg-tertiary rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-2 mb-6">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="h-7 w-16 rounded-full bg-bg-tertiary animate-pulse" />
          ))}
        </div>
        <div className="relative">
          <div className="absolute top-0 bottom-0 w-px bg-bg-tertiary left-[44px] lg:left-[82px]" />
          <div className="flex flex-col gap-4">
            {[3, 2, 4, 2].map((count, gi) => (
              <div key={gi} className="flex items-start">
                <div className="flex-shrink-0 flex justify-end pt-4 w-8 lg:w-16">
                  <div className="h-3.5 w-10 bg-bg-tertiary rounded animate-pulse" />
                </div>
                <div className="flex-shrink-0 flex justify-center pt-4 w-6 lg:w-9">
                  <div className="w-2.5 h-2.5 rounded-full bg-bg-tertiary" />
                </div>
                <div className="flex-1 flex flex-col">
                  {Array.from({ length: count }).map((_, ri) => (
                    <div key={ri} className="flex items-center gap-4 px-3 py-3">
                      <div className="w-10 h-10 rounded bg-bg-tertiary animate-pulse flex-shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3.5 bg-bg-tertiary rounded animate-pulse" style={{ width: `${50 + (ri * 17) % 35}%` }} />
                      </div>
                      <div className="h-5 w-12 rounded-full bg-bg-tertiary animate-pulse" />
                      <div className="h-3 w-8 bg-bg-tertiary rounded animate-pulse" />
                      <div className="w-6 h-6 rounded-full bg-bg-tertiary animate-pulse" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg-primary/60 backdrop-blur-[2px] pointer-events-none">
        <DischecLoader size={80} />
      </div>
      </div>
    )
  }

  if (!artist) {
    return <div className="max-w-5xl mx-auto w-full px-4 py-6 md:px-8 lg:px-16 lg:py-12"><p className="text-text-secondary text-sm">Artiste introuvable.</p></div>
  }

  return (
    <div className="max-w-5xl mx-auto w-full px-4 py-6 md:px-8 lg:px-16 lg:py-12">
      <div className="flex items-center gap-4 md:gap-6 mb-6">
        <Image
          src={artist.picture_xl}
          alt={artist.name}
          width={112}
          height={112}
          className="rounded-lg object-cover flex-shrink-0 w-20 h-20 md:w-28 md:h-28"
          priority
        />
        <div className="flex-1 min-w-0 flex flex-col justify-center min-h-[75px] md:min-h-[120px]">
          <h1 className={`${textStyles.display} text-text-primary break-words`}>{artist.name}</h1>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px bg-border rounded-xl overflow-hidden border border-border mb-6 lg:flex lg:gap-0 lg:bg-bg-secondary/50 lg:divide-x lg:divide-border">
        <StatCard icon={<Music2 size={20} style={{ color: 'var(--primary)' }} />} value={albums.length} label="sorties" />
        <StatCard icon={<CheckCircle2 size={20} style={{ color: 'var(--primary)' }} />} value={stats.terminées} label="terminées" />
        <StatCard icon={<Percent size={20} style={{ color: 'var(--primary)' }} />} value={`${stats.pct}%`} label="écouté" />
        <StatCard icon={<Headphones size={20} style={{ color: 'var(--primary)' }} />} value={stats.tracksEcoutes} label="tracks écoutés" />
      </div>

      <div className="flex items-center justify-between gap-3 mb-6 h-9">

        <div className={`flex gap-1 ${searchOpen ? 'hidden lg:flex' : 'flex'}`}>
          {(['all', 'album', 'ep', 'single'] as const).map(f => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                activeFilter === f
                  ? 'bg-bg-tertiary text-text-primary'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {f === 'all' ? 'Tout' : f === 'album' ? 'Albums' : f === 'ep' ? 'EP' : 'Singles'}
            </button>
          ))}
        </div>

        <div className="relative hidden lg:block w-52 flex-shrink-0">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Rechercher..."
            className="w-full bg-bg-secondary border border-border rounded-lg pl-8 pr-7 py-1.5 text-text-primary text-sm outline-none focus:border-primary transition-colors placeholder:text-text-disabled"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-secondary transition-colors">
              <X size={12} />
            </button>
          )}
        </div>

        {!searchOpen && (
          <button onClick={() => setSearchOpen(true)} className="lg:hidden p-1 flex-shrink-0 text-text-secondary hover:text-text-primary transition-colors">
            <Search size={16} />
          </button>
        )}

        {searchOpen && (
          <div className="lg:hidden flex flex-1 min-w-0 items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Rechercher une sortie..."
                autoFocus
                onKeyDown={e => { if (e.key === 'Escape') { setSearchOpen(false); setSearchQuery('') } }}
                className="w-full bg-bg-secondary border border-border rounded-lg pl-8 pr-3 py-1.5 text-text-primary text-sm outline-none focus:border-primary transition-colors placeholder:text-text-disabled"
              />
            </div>
            <button
              onClick={() => { setSearchOpen(false); setSearchQuery('') }}
              className="flex-shrink-0 text-text-disabled hover:text-text-secondary transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        )}

      </div>

      {groupedByYear.length === 0 && (
        <p className={`${textStyles.body} text-text-secondary py-4`}>
          {searchQuery
            ? <>Aucune sortie pour &laquo;&nbsp;{searchQuery}&nbsp;&raquo;</>
            : 'Aucune sortie dans cette catégorie.'
          }
        </p>
      )}

      {groupedByYear.length > 0 && (
        <div className="relative">
          <div
            className="absolute top-0 bottom-0 w-px left-[44px] lg:left-[82px]"
            style={{ backgroundColor: 'var(--border-color)' }}
          />

          <div className="flex flex-col gap-4">
            {groupedByYear.map(({ year, releases }) => (
              <div key={year} className="flex items-start">
                <span
                  className={`flex-shrink-0 w-8 lg:w-16 ${textStyles.body} font-semibold leading-none text-text-disabled pt-3.5 text-right`}
                >
                  {year}
                </span>

                <div className="flex-shrink-0 flex justify-center pt-4 w-6 lg:w-9">
                  <div className="w-2.5 h-2.5 rounded-full border border-border bg-bg-primary relative z-10" />
                </div>

                <div className="flex-1 min-w-0 flex flex-col">
                  {releases.map((album, i) => {
                    const tracks = albumTracksMap.get(album.id)
                    return (
                      <ReleaseRow
                        key={album.id}
                        album={album}
                        total={tracks?.length}
                        listenedCount={tracks?.filter(tid => listenedIds.has(tid)).length}
                        rating={fullyListenedAlbumIds.has(album.id) ? (albumRatingMap.get(album.id) ?? trackAvgMap.get(album.id)) : undefined}
                        onClick={() => setSelectedAlbum(album)}
                        showDivider={i < releases.length - 1}
                      />
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Panel
        isOpen={!!selectedAlbum}
        onClose={() => setSelectedAlbum(null)}
        progress={selectedAlbumProgress}
      >
        {selectedAlbum && (
          <AlbumDetail
            album={selectedAlbum}
            artistName={artist.name}
            listenedIds={listenedIds}
            ratingMap={ratingMap}
            albumRating={albumRatingMap.get(selectedAlbum.id)}
            albumListenedAtUser={albumUserDateMap.get(selectedAlbum.id) ?? null}
            listenedDateMap={listenedDateMap}
            onToggleTrack={handleToggleTrack}
            onRateTrack={handleRateTrack}
            onRateAlbum={(rating) => handleRateAlbum(selectedAlbum.id, rating)}
            onRemoveTrackRating={handleRemoveTrackRating}
            onRemoveAlbumRating={() => handleRemoveAlbumRating(selectedAlbum.id)}
            onTracksLoaded={handleTracksLoaded}
            onCheckAll={handleCheckAll}
            onUncheckAll={handleUncheckAll}
            onSetTrackDate={handleSetTrackDate}
            onSetAlbumDate={(date) => handleSetAlbumDate(selectedAlbum.id, date)}
            onSetSingleDate={(mainTrackId, date) => handleSetSingleDate(selectedAlbum.id, mainTrackId, date)}
          />
        )}
      </Panel>
    </div>
  )
}
