import type { Config } from './types.ts';
import { RequestClient } from './requests.ts';
import {
  Monitors,
  PSPs,
  MaintenanceWindows,
  Users,
  Integrations,
  Incidents,
  MonitorGroups,
  PSPAnnouncements,
  Tags,
} from './parts/index.ts';
import { UptimeRobotTools } from './tools.ts';

/**
 * Entry point for V3 of the Uptime Robot API. API surface is grouped by resource;
 * call through the nested clients (e.g. `service.monitors.getAll()`).
 */
export class UptimeRobotService {
  readonly tools = new UptimeRobotTools();
  readonly monitors: Monitors;
  readonly psps: PSPs;
  readonly maintenanceWindows: MaintenanceWindows;
  readonly users: Users;
  readonly integrations: Integrations;
  readonly incidents: Incidents;
  readonly monitorGroups: MonitorGroups;
  readonly pspAnnouncements: PSPAnnouncements;
  readonly tags: Tags;

  /** 
   * Instantiates the UptimeRobotService with the given configuration.
   * 
   * @param config - The configuration object containing the API key.
   * 
   * @example
   * ```typescript
   * const service = new UptimeRobotService({ apiKey: 'your-api-key' });
   * ```
   */
  constructor(config: Config) {
    const client = new RequestClient(config.apiKey, 'https://api.uptimerobot.com/v3');
    this.monitors = new Monitors(client);
    this.psps = new PSPs(client);
    this.maintenanceWindows = new MaintenanceWindows(client);
    this.users = new Users(client);
    this.integrations = new Integrations(client);
    this.incidents = new Incidents(client);
    this.monitorGroups = new MonitorGroups(client);
    this.pspAnnouncements = new PSPAnnouncements(client);
    this.tags = new Tags(client);
  }
}
