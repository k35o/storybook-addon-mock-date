import type { Renderer, ProjectAnnotations } from 'storybook/internal/types';

import { GLOBAL_KEY } from './constants';
import { installMockedClock } from './with-mock-time';

const preview: ProjectAnnotations<Renderer> = {
  initialGlobals: { [GLOBAL_KEY]: undefined },
  beforeEach: [installMockedClock],
};

export default preview;
