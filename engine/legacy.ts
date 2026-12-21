import type { BackstagePerson } from './backstage';
import { secondTerm } from './secondTerm';
import { EndingType, type GameState } from './types';

// Only the decision on air earns a portrait. A conversation alone is never a commitment.
export function airedOffer(s: GameState, person: BackstagePerson) {
  return !!s.backstage?.some(meeting => meeting.person === person && s.campaign?.journal.some(row =>
    row.eventId === 'voice_' + s.campaign?.id + '_' + meeting.term * 5 &&
    row.choiceId === 'backstage_' + person && row.year > meeting.year));
}

export const contacts = [
  {id:'air_ece', person:'Ece', title:'Aile sözü', goal:'Seçim yayınında Ece’nin teklifini uygula.'},
  {id:'air_orhan', person:'Orhan', title:'Parti sözü', goal:'Seçim yayınında Orhan’ın teklifini uygula.'},
  {id:'air_nehir', person:'Nehir', title:'Rakiple el sıkış', goal:'Seçim yayınında Nehir Sarp’ın teklifini uygula.'},
] as const;

// Every distinction can be earned in the free story. No entitlement checks or timers.
export const distinctions = [
  { id: 'word', title: 'Sözünün eri', goal: 'İlk seçime kadar verdiğin sözü tut.',
    earned: (s: GameState) => s.campaign?.outcome === 'kept' },
  { id: 'clean', title: 'Açık sandık', goal: 'Hilesiz bir seçim kazan.',
    earned: (s: GameState) => s.elections.some(e => e.won && !e.fraudUsed) },
  { id: 'both', title: 'Çifte zafer', goal: 'Sözünü tut ve ilk seçimi hilesiz kazan.',
    earned: (s: GameState) => s.campaign?.outcome === 'kept' && !!s.elections[0]?.won && !s.elections[0].fraudUsed },
  { id: 'return', title: 'Eski dostlar', goal: 'İlk dönemden birinin yeni talebini karara bağla.',
    earned: (s: GameState) => s.eventHistory.some(e => e.eventId.startsWith('return_')) },
  { id: 'mic', title: 'Açık mikrofon', goal: 'Rakibinle canlı yayında sözü hikâyendeki kişiye bırak.',
    earned: (s: GameState) => secondTerm(s.campaign)?.debate === 'mic' },
  { id: 'joint', title: 'Ortak imza', goal: 'Kararı halkla paylaş ve başladığın işi tamamla.',
    earned: (s: GameState) => {
      const arc = secondTerm(s.campaign);
      return arc?.council === 'council' && arc.verdict === 'stay';
    } },
  { id: 'rematch', title: 'Rövanş', goal: 'Nehir Sarp’la iki kez seçim yayınına çık.',
    earned: (s: GameState) => !!secondTerm(s.campaign)?.later },
  { id: 'trust', title: 'Temiz defter', goal: 'Görevi en az 65 ekonomi ve en fazla 25 yolsuzlukla bitir.',
    earned: (s: GameState) => s.economy.score >= 65 && s.political.corruption <= 25 },
  { id: 'handover', title: 'Devir teslim', goal: 'İktidarı barışçıl yoldan devret.',
    earned: (s: GameState) => s.meta.endingType === EndingType.PeacefulTransfer },
  { id: 'three', title: 'Üç dönem', goal: 'Üst üste üç seçimi hilesiz kazan.',
    earned: (s: GameState) => s.elections.some((_,i) => i>=2 && s.elections.slice(i-2,i+1).every(e=>e.won && !e.fraudUsed)) },
  { id: 'reform', title: 'Kalıcı reform', goal: 'İki dönemin ardından reformcu finaline ulaş.',
    earned: (s: GameState) => s.meta.endingType === EndingType.TheReformer },
  ...contacts.map(item => ({...item, earned: (s:GameState) => airedOffer(s,item.person)})),
] as const;

export function awards(s: GameState) {
  return distinctions.filter(item => item.earned(s));
}
