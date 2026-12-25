// Blue's conversation on the home screen, started from what the engine says is waiting.
import { Talk, type TalkVars } from '../../lib/talk.ts';
import story from './blue.ink';

export const homeTalk = (vars: TalkVars = {}) => new Talk(story, vars);
