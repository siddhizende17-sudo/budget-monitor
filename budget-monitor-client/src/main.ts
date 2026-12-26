import { Chart, registerables } from 'chart.js';

// Register all Chart.js scales, controllers, elements, and plugins (tooltip,
// legend, etc.). Registering the full set avoids "<x> is not a registered
// scale/element/controller" errors as new chart types are added, and ensures
// the legends/tooltips required by design.md are always available.
Chart.register(...registerables);

import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));