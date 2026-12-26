import { describe, expect, it } from 'vitest';
import { illustrationColour } from '../../components/illustration/illustration.component';
import { groupEmblem, groupName } from './animal-groups';

describe('animal groups', () => {
  it('has a name and an emblem for a group', () => {
    expect(groupName('owls')).toBe('Owls & night birds');
    expect(groupEmblem('owls', 'birds')).toBe('group_owls');
    expect(illustrationColour('group_owls')).toBe('#2f4c56');
  });

  it.each([null, undefined, '', 'dragons'])(
    'takes the feather or the paw print for %s',
    (group) => {
      expect(groupName(group)).toBe('');
      expect(groupEmblem(group, 'birds')).toBe('group_birds');
      expect(groupEmblem(group, 'mammals')).toBe('group_mammals');
    },
  );
});
