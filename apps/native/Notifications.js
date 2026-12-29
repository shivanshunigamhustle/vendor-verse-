import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import Bell from 'lucide-react-native/icons/bell'
import CheckCheck from 'lucide-react-native/icons/check-check'

export default function Notifications({ items, token, request, setData, onOpenResource }) {
  const [hasMore, setHasMore] = useState(items.length === 50), [loadingMore, setLoadingMore] = useState(false)
  const moreInFlight = useRef(false), mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
  const [pending, setPending] = useState(''), [error, setError] = useState(''), [unread, setUnread] = useState(null), [countVersion, setCountVersion] = useState(0)
  useEffect(() => {
    let active = true
    setUnread(null)
    request('/me/notifications/unread-count', token).then(result => { if (active && Number.isInteger(result.count)) setUnread(result.count) }).catch(() => {})
    return () => { active = false }
  }, [token, request, countVersion])
  async function loadMore() {
    if (moreInFlight.current || pending || !items.length) return
    moreInFlight.current = true; setLoadingMore(true); setError('')
    try {
      const result = await request(`/me/notifications?limit=50&beforeId=${encodeURIComponent(items[items.length - 1].id)}`, token)
      if (!mounted.current) return
      const older = result.notifications || []
      setHasMore(older.length === 50)
      setData(current => {
        const existing = current?.notifications || []
        const ids = new Set(existing.map(item => item.id))
        return { ...current, notifications: [...existing, ...older.filter(item => !ids.has(item.id))] }
      })
    } catch (e) { if (mounted.current) setError(e.message) } finally { moreInFlight.current = false; if (mounted.current) setLoadingMore(false) }
  }
  async function open(note) {
    if (pending || moreInFlight.current) return
    setPending(note.id); setError('')
    try {
      const resource = note.linkedResource
      const booking = resource.type === 'booking' ? await request(`/remote-bookings/${encodeURIComponent(resource.id)}`, token) : null
      if (booking && !['customer', 'vendor'].includes(booking.viewerRole)) throw new Error('This booking could not be opened for your account.')
      if (!note.read) await request(`/me/notifications/${encodeURIComponent(note.id)}/read`, token, 'POST')
      onOpenResource(resource, booking, note.eventType)
    } catch (e) { setError(e.message) } finally { if (mounted.current) setPending('') }
  }
  async function mark(id) {
    if (pending || moreInFlight.current) return
    setPending(id); setError('')
    try {
      await request(id === 'all' ? '/me/notifications/read-all' : `/me/notifications/${encodeURIComponent(id)}/read`, token, 'POST')
      setData(current => ({...current, notifications:(current?.notifications || []).map(item => id === 'all' || item.id === id ? {...item,read:true} : item)}))
      setCountVersion(value => value + 1)
    } catch (e) { setError(e.message) } finally { setPending('') }
  }
  return <View style={s.page}>{<View style={s.summary}><View style={s.summaryIcon}><Bell size={22} color="#315f83"/></View><View style={s.copy}><Text style={s.summaryTitle}>Updates</Text><Text style={s.summaryText}>{unread === null ? 'Unread count unavailable' : unread ? `${unread} unread ${unread === 1 ? 'notification' : 'notifications'}` : 'All caught up'}</Text></View>{(unread === null || unread > 0) && <Pressable accessibilityRole="button" accessibilityLabel="Mark all notifications as read" accessibilityState={{disabled:!!pending || loadingMore}} disabled={!!pending || loadingMore} onPress={() => mark('all')} style={s.markAll}>{pending === 'all' ? <ActivityIndicator size="small" color="#315f83"/> : <><CheckCheck size={16} color="#315f83"/><Text style={s.markText}>Read all</Text></>}</Pressable>}</View>}{!!error && <Text style={s.error}>{error}</Text>}{!items.length ? <View style={s.empty}><View style={s.emptyArtwork} accessible={false}><View style={s.emptyHalo}><View style={s.emptyIcon}><Bell size={34} color="#315f83" strokeWidth={1.7}/></View></View><View style={s.emptyAccent}><CheckCheck size={15} color="#fff" strokeWidth={2.5}/></View></View><Text style={s.emptyTitle}>No updates yet</Text><Text style={s.emptyText}>Your updates will appear here.</Text></View> : <><Text style={s.section}>RECENT ACTIVITY</Text>{items.map(note => <View key={note.id} style={[s.card,!note.read && s.unreadCard]}><View style={[s.icon,!note.read && s.unreadIcon]}><Bell size={19} color="#315f83"/></View><View style={s.copy}><View style={s.titleRow}><Text style={s.title}>{note.payload?.title || String(note.eventType || 'Notification').replace(/[._-]+/g, ' ')}</Text>{!note.read && <View accessibilityLabel="Unread" style={s.dot}/>}</View>{!!note.payload?.body && <Text style={s.body}>{note.payload.body}</Text>}<Text style={s.time}>{note.createdAt && !Number.isNaN(Date.parse(note.createdAt)) ? new Date(note.createdAt).toLocaleString() : 'Date unavailable'}</Text>{['listing', 'conversation', 'booking', 'rfq'].includes(note.linkedResource?.type) && typeof note.linkedResource?.id === 'string' && !!note.linkedResource.id.trim() && <Pressable accessibilityRole="button" accessibilityLabel="Open notification" accessibilityState={{disabled:!!pending || loadingMore}} disabled={!!pending || loadingMore} onPress={() => open(note)} style={s.readButton}><Text style={s.readText}>{pending === note.id ? 'Opening?' : 'Open'}</Text></Pressable>}{!note.read && <Pressable accessibilityRole="button" accessibilityLabel="Mark notification as read" accessibilityState={{disabled:!!pending || loadingMore}} disabled={!!pending || loadingMore} onPress={() => mark(note.id)} style={s.readButton}><Text style={s.readText}>{pending === note.id ? 'Updating…' : 'Mark as read'}</Text></Pressable>}</View></View>)}{hasMore && <Pressable accessibilityRole="button" accessibilityState={{disabled:loadingMore || !!pending}} disabled={loadingMore || !!pending} onPress={loadMore} style={s.loadMore}><Text style={s.readText}>{loadingMore ? "Loading?" : "Load older notifications"}</Text></Pressable>}</>}</View>
}
const s=StyleSheet.create({page:{gap:12},summary:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:'#eaf3f8',borderRadius:18,padding:15},summaryIcon:{width:46,height:46,borderRadius:15,backgroundColor:'#fff',alignItems:'center',justifyContent:'center'},copy:{flex:1,gap:5},summaryTitle:{fontSize:15,fontWeight:'800',color:'#1d3a59'},summaryText:{fontSize:12,color:'#71899c'},markAll:{flexDirection:'row',alignItems:'center',gap:5,paddingVertical:8,paddingHorizontal:5},markText:{fontSize:11,fontWeight:'800',color:'#315f83'},section:{fontSize:10,fontWeight:'800',letterSpacing:1.1,color:'#8295a5',marginTop:8},card:{backgroundColor:'#fff',borderRadius:18,borderWidth:1,borderColor:'#e5eef4',padding:15,flexDirection:'row',gap:12},unreadCard:{borderColor:'#c8dfec',backgroundColor:'#f8fcfe'},icon:{width:40,height:40,borderRadius:13,backgroundColor:'#f0f5f8',alignItems:'center',justifyContent:'center'},unreadIcon:{backgroundColor:'#e3f1f8'},titleRow:{flexDirection:'row',alignItems:'center',gap:8},title:{flex:1,fontSize:14,lineHeight:20,fontWeight:'800',color:'#1d3a59'},dot:{width:8,height:8,borderRadius:4,backgroundColor:'#315f83'},body:{fontSize:13,lineHeight:19,color:'#60798c'},time:{fontSize:11,color:'#879aaa'},readButton:{alignSelf:'flex-start',paddingVertical:5},readText:{fontSize:12,fontWeight:'800',color:'#315f83'},empty:{backgroundColor:'#fff',borderRadius:24,paddingHorizontal:28,paddingTop:36,paddingBottom:27,alignItems:'center',borderWidth:1,borderColor:'#e5eef4',marginTop:6},emptyArtwork:{width:120,height:120,alignItems:'center',justifyContent:'center',marginBottom:22},emptyHalo:{width:120,height:120,borderRadius:60,backgroundColor:'#f0f7fa',alignItems:'center',justifyContent:'center'},emptyIcon:{width:78,height:78,borderRadius:27,backgroundColor:'#e1eff6',alignItems:'center',justifyContent:'center'},emptyAccent:{position:'absolute',right:16,bottom:16,width:28,height:28,borderRadius:14,backgroundColor:'#638fa9',borderWidth:3,borderColor:'#fff',alignItems:'center',justifyContent:'center'},emptyTitle:{fontSize:20,fontWeight:'800',color:'#1d3a59',textAlign:'center'},emptyText:{fontSize:13,lineHeight:21,color:'#73899a',textAlign:'center',marginTop:9,maxWidth:260},loadMore:{alignSelf:'center',padding:12},limit:{fontSize:12,color:'#8295a5',textAlign:'center',paddingVertical:6},error:{color:'#a32626',lineHeight:20}})
