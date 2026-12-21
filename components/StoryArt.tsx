import React from 'react';
import { Image, View } from 'react-native';
import type { CampaignId } from '../engine/campaign';

const faces = ['Sevim','Cem','Selin','Nehir','Ece','Orhan','Duru','Voter','Unknown'] as const;
export type Person = typeof faces[number];
export const witnesses: Record<CampaignId, Person> = { mandate: 'Sevim', blackout: 'Cem', press: 'Selin' };

// A single, locally bundled contact sheet. Inset each tile by a pixel to keep its
// neighbours out on fractional device scales. The surrounding text names the person.
export function Portrait({who, size = 52}: {who: Person; size?: number}) {
  const index = faces.indexOf(who);
  const tile = size + 2;
  return <View testID={'portrait-' + who} accessible={false} style={{width:size,height:size,
    borderRadius:size / 2, overflow:'hidden',backgroundColor:'#D7B87E',flexShrink:0}}>
    <Image source={require('../assets/people.jpg')} accessible={false} fadeDuration={0}
      style={{position:'absolute',width:tile*3,height:tile*3, left:-1-(index%3)*tile,top:-1-Math.floor(index/3)*tile}}/>
  </View>;
}

export function TabGlyph({name,color}:{name:'desk'|'cabinet'|'journal';color:string}) {
  const rule = {height:1.6,backgroundColor:color};
  const border = {borderColor:color,borderWidth:1.6,borderRadius:2};
  return <View style={{height:17,width:21,justifyContent:'center'}} accessible={false}>
    {name==='desk' ? <View style={[border,{height:16,padding:2.5,gap:2}]}>
      <View style={rule}/>
      <View style={{flex:1,flexDirection:'row',gap:2}}>
        <View style={{width:5,backgroundColor:color}}/>
        <View style={{flex:1,justifyContent:'space-between'}}><View style={rule}/><View style={rule}/></View>
      </View>
    </View> : name==='cabinet' ? <>
      <View style={{borderBottomColor:color,borderBottomWidth:5,borderLeftWidth:10,
        borderRightWidth:10,borderLeftColor:'transparent',borderRightColor:'transparent'}}/>
      <View style={{height:10,paddingHorizontal:2,paddingVertical:1.4,flexDirection:'row',justifyContent:'space-between'}}>
        {[1,2,3,4].map(i=><View key={i} style={{width:2,backgroundColor:color}}/>)}
      </View>
      <View style={rule}/>
    </> : <View style={[border,{height:17,width:15,alignSelf:'center',paddingLeft:2}]}>
      <View style={{height:'100%',borderLeftColor:color,borderLeftWidth:1.5}}/>
    </View>}
  </View>;
}

// Choice ids repeat in different chapters. Key each scene by its event as well.
const yearPhotos: Record<string, number> = {
  'campaign_mandate_0/guarantee': 0, 'campaign_mandate_0/flats': 1,
  'campaign_mandate_2/mall': 2, 'campaign_mandate_2/cooperative': 3, 'campaign_mandate_2/sell': 4,
  'campaign_blackout_0/clinic': 5, 'campaign_blackout_0/mill': 6,
  'campaign_press_0/redact': 7, 'campaign_press_0/full': 8,
};

export function NewsPhoto({event,choice}:{event:string;choice:string}) {
  const index = yearPhotos[event + '/' + choice];
  if (index === undefined) return null;
  const x = index % 3, y = Math.floor(index/3);
  return <View accessible={false} testID={'news-photo-'+choice}
    style={{width:'100%',aspectRatio:2,overflow:'hidden',borderRadius:3}}>
    <Image source={require('../assets/editions.jpg')} accessible={false} fadeDuration={0} resizeMode="stretch"
      style={{position:'absolute',width:'306%',height:'306%',left:`${-1-x*102}%`,top:`${-1-y*102}%`}}/>
  </View>;
}
