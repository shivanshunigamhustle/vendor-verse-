import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Check, Store } from 'lucide-react-native'

export default function VendorBusinessSelector({ vendors, vendor, onSelect, disabled = false }) {
  if (!vendors.length) return null
  return <View style={styles.section}>
    <Text style={styles.label}>{vendors.length === 1 ? 'BUSINESS' : 'SELECT BUSINESS'}</Text>
    {vendors.map(item => {
      const selected = item.id === vendor?.id
      const content = <><View style={styles.icon}><Store size={19} color="#397399" /></View><View style={styles.copy}><Text style={styles.name}>{item.tradingName || item.legalName}</Text><Text style={styles.caption}>{vendors.length === 1 ? 'Your business' : selected ? 'Selected business' : 'Tap to select'}</Text></View>{vendors.length > 1 && selected && <View style={styles.check}><Check size={15} color="#fff" /></View>}</>
      return vendors.length === 1
        ? <View key={item.id} style={styles.item}>{content}</View>
        : <Pressable key={item.id} accessibilityRole="radio" disabled={disabled} accessibilityState={{ checked: selected, disabled }} onPress={() => onSelect(item)} style={({ pressed }) => [styles.item, selected && styles.selected, pressed && styles.pressed]}>{content}</Pressable>
    })}
  </View>
}
const styles = StyleSheet.create({
  section:{gap:8},label:{fontSize:10,fontWeight:'800',letterSpacing:1,color:'#718799',marginLeft:2},
  item:{flexDirection:'row',alignItems:'center',gap:12,padding:14,backgroundColor:'#fff',borderWidth:1,borderColor:'#e1ebf2',borderRadius:16},
  selected:{borderColor:'#a8cada',backgroundColor:'#f6fbfe'},pressed:{opacity:.7},
  icon:{width:40,height:40,borderRadius:12,backgroundColor:'#eaf4fb',alignItems:'center',justifyContent:'center'},
  copy:{flex:1,gap:2},name:{fontSize:15,fontWeight:'800',color:'#14284b'},caption:{fontSize:12,color:'#718799'},
  check:{width:23,height:23,borderRadius:12,backgroundColor:'#397399',alignItems:'center',justifyContent:'center'},
})
