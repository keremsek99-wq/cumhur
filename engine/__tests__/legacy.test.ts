import { createInitialState } from '../initialState';
import { initializeCampaign } from '../campaign';
import { awards } from '../legacy';
import { EndingType } from '../types';

test('the free campaign can earn a double win, but a rigged ballot does not count', () => {
  const s = initializeCampaign(createInitialState(), 'mandate');
  s.campaign!.outcome = 'kept';
  s.elections.push({year:2028,won:true,score:57,margin:7,opponentStrength:43,fraudUsed:true});
  expect(awards(s).map(item => item.id)).toEqual(['word']);
  s.elections[0].fraudUsed = false;
  expect(awards(s).map(item => item.id)).toEqual(['word','clean','both']);
  s.meta.endingType = EndingType.PeacefulTransfer;
  expect(awards(s).map(item => item.id)).toContain('handover');
});
