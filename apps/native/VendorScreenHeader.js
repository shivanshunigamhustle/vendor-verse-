import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import ArrowLeft from 'lucide-react-native/icons/arrow-left'

export default function VendorScreenHeader({ title, onBack, backLabel = 'Back to profile' }) {
  return <View style={styles.header}>
    <Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} hitSlop={8} style={({ pressed }) => [styles.back, pressed && styles.backPressed]}>
      <ArrowLeft size={21} color="#315f83" strokeWidth={2.1}/>
    </Pressable>
    <View style={styles.copy}><Text style={styles.eyebrow}>VENDOR WORKSPACE</Text><Text accessibilityRole="header" style={styles.title}>{title}</Text></View>
  </View>
}
const styles=StyleSheet.create({header:{flexDirection:'row',alignItems:'center',gap:13,paddingVertical:8,marginBottom:5},back:{width:44,height:44,borderRadius:15,backgroundColor:'#fff',borderWidth:1,borderColor:'#e1ebf2',alignItems:'center',justifyContent:'center'},backPressed:{backgroundColor:'#eaf3f8'},copy:{flex:1,gap:3},eyebrow:{fontSize:10,fontWeight:'800',letterSpacing:1,color:'#8295a5'},title:{fontSize:22,fontWeight:'800',color:'#14284b'}})
