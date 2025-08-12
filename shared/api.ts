/**
 * Shared code between client and server
 * Useful to share types between client and server
 * and/or small pure JS functions that can be used on both client and server
 */

/**
 * Example response type for /api/demo
 */
export interface DemoResponse {
  message: string;
}

/**
 * Alarm types for real-time alarm data from cc_landing database
 */
export interface AlarmData {
  id: string;
  uuid: string;
  alarm_id: string;
  unit: string;
  name: string;
  type: string; // Required for compatibility
  description: string;
  severity: 'DIAGNOSTICS' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  timestamp: string;
  duration?: string; // For backward compatibility
  status: 'Active' | 'Acknowledged' | 'Cleared';
  eventtype: string;
  location: string;
  category: string;
  acknowledgedBy?: string; // For backward compatibility
  acknowledgedAt?: string; // For backward compatibility
}

export interface AlarmsResponse {
  alarms: AlarmData[];
  total_count: number;
  timestamp: string;
}
