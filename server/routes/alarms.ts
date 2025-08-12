import { RequestHandler } from "express";
import { getDatabasePool } from "../config/database";
import { RowDataPacket } from 'mysql2';

export interface DatabaseAlarm extends RowDataPacket {
  uuid: string;
  alarm_id: string;
  eventtype: string;
  eventtime: string;
  inserted_at: string;
  eventtime_dt: string;
  source?: string;
  priority?: string;
  displaypath?: string;
  location?: string;
  category?: string;
}

export interface AlarmResponse {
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
}

export const handleGetAlarms: RequestHandler = async (req, res) => {
  try {
    const pool = getDatabasePool();
    
    // Query to get recent alarms with their details
    const query = `
      SELECT 
        da.uuid,
        da.alarm_id,
        da.eventtype,
        da.eventtime,
        da.inserted_at,
        da.eventtime_dt,
        dad.source,
        dad.priority,
        dad.displaypath,
        dad.location,
        dad.category
      FROM cc_landing.data_alarms da
      LEFT JOIN cc_landing.data_alarms_dict dad ON da.alarm_id = dad.id
      ORDER BY da.inserted_at DESC
      LIMIT 50
    `;

    const [rows] = await pool.execute<DatabaseAlarm[]>(query);
    
    const alarms: AlarmResponse[] = rows.map((row, index) => {
      // Extract unit name from source or use default
      let unit = 'Unknown Unit';
      if (row.source) {
        const unitMatch = row.source.match(/MoorUnit(\d+)/i);
        if (unitMatch) {
          unit = `Unit ${unitMatch[1]}`;
        }
      }

      // Extract alarm name and description from source
      let name = 'System Alarm';
      let description = 'Alarm detected';
      if (row.source) {
        const alarmMatch = row.source.match(/\/alm:(.+)$/);
        if (alarmMatch) {
          description = alarmMatch[1];
          name = description; // Use the full alarm description as the name
        }
      }

      // Determine severity based on priority: 0-diagnostics, 1-low, 2-medium, 3-high, 4-critical
      let severity: 'DIAGNOSTICS' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'DIAGNOSTICS';
      const priorityNum = parseInt(row.priority || '0');
      switch (priorityNum) {
        case 0:
          severity = 'DIAGNOSTICS';
          break;
        case 1:
          severity = 'LOW';
          break;
        case 2:
          severity = 'MEDIUM';
          break;
        case 3:
          severity = 'HIGH';
          break;
        case 4:
          severity = 'CRITICAL';
          break;
        default:
          severity = 'DIAGNOSTICS';
      }

      // Determine status based on eventtype
      let status: 'Active' | 'Acknowledged' | 'Cleared' = 'Active';
      if (row.eventtype === '1') {
        status = 'Acknowledged';
      } else if (row.eventtype === '2') {
        status = 'Cleared';
      }

      return {
        id: `${row.alarm_id}-${index}`,
        uuid: row.uuid,
        alarm_id: row.alarm_id,
        unit,
        name,
        type: name, // For backward compatibility
        description,
        severity,
        timestamp: row.eventtime_dt || row.inserted_at,
        duration: '0h', // For backward compatibility
        status,
        eventtype: row.eventtype,
        location: row.location || '1',
        category: row.category || '0'
      };
    });

    res.json({
      alarms,
      total_count: alarms.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Failed to fetch alarms:', error);

    // Check if it's a database connection error - fallback to sample data
    if (error instanceof Error && (
      error.message.includes('ECONNREFUSED') ||
      error.message.includes('connect ETIMEDOUT') ||
      error.message.includes('ER_BAD_DB_ERROR')
    )) {
      console.log('Database not available, using sample data from cc_landing structure');

      // Extended sample data for full alarms list
      const sampleAlarms: AlarmResponse[] = [
        {
          id: "43-0",
          uuid: "001d3fb8-73a8-4ceb-95a9-d779ee69fe7a",
          alarm_id: "43",
          unit: "Unit 1",
          name: "U1 Warping Failed to Move Left",
          type: "Warping",
          description: "U1 Warping Failed to Move Left",
          severity: "HIGH",
          timestamp: "2025-08-01 13:18:37",
          duration: "2h 30m",
          status: "Acknowledged",
          eventtype: "1",
          location: "1",
          category: "0"
        },
        {
          id: "2-1",
          uuid: "0029380f-fcac-4640-ac53-e5c61e66e6db",
          alarm_id: "2",
          unit: "Unit 1",
          name: "U1 Stepping Failed to Couple",
          type: "Stepping",
          description: "U1 Stepping Failed to Couple",
          severity: "HIGH",
          timestamp: "2025-07-30 10:28:01",
          duration: "1h 42m",
          status: "Cleared",
          eventtype: "2",
          location: "1",
          category: "0"
        },
        {
          id: "62-2",
          uuid: "0029380f-fcac-4640-ac53-e5c61e66e6db",
          alarm_id: "62",
          unit: "Unit 1",
          name: "U1 Mooring Failed to Reach Vessel",
          type: "Mooring",
          description: "U1 Mooring Failed to Reach Vessel",
          severity: "HIGH",
          timestamp: "2025-07-30 10:26:02",
          duration: "5m",
          status: "Active",
          eventtype: "0",
          location: "1",
          category: "0"
        },
        {
          id: "29-3",
          uuid: "0029380f-fcac-4640-ac53-e5c61e66e6db",
          alarm_id: "29",
          unit: "Unit 1",
          name: "U1 Stepping Failed to Decouple",
          type: "Stepping",
          description: "U1 Stepping Failed to Decouple",
          severity: "MEDIUM",
          timestamp: "2025-07-23 16:20:42",
          duration: "45m",
          status: "Active",
          eventtype: "0",
          location: "1",
          category: "0"
        },
        {
          id: "31-4",
          uuid: "0029380f-fcac-4640-ac53-e5c61e66e6db",
          alarm_id: "31",
          unit: "Unit 1",
          name: "U1 Parking C3 Failed to Park",
          type: "Parking",
          description: "U1 Parking C3 Failed to Park",
          severity: "LOW",
          timestamp: "2025-07-23 16:20:42",
          duration: "15m",
          status: "Acknowledged",
          eventtype: "1",
          location: "1",
          category: "0"
        }
      ];

      res.json({
        alarms: sampleAlarms,
        total_count: sampleAlarms.length,
        timestamp: new Date().toISOString(),
        note: "Using sample data - database not accessible"
      });
    } else {
      res.status(500).json({
        error: 'Failed to fetch alarms from database',
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      });
    }
  }
};

export const handleGetRecentAlarms: RequestHandler = async (req, res) => {
  try {
    const pool = getDatabasePool();
    
    // Query to get only the most recent alarms (last 24 hours)
    const query = `
      SELECT 
        da.uuid,
        da.alarm_id,
        da.eventtype,
        da.eventtime,
        da.inserted_at,
        da.eventtime_dt,
        dad.source,
        dad.priority,
        dad.displaypath,
        dad.location,
        dad.category
      FROM cc_landing.data_alarms da
      LEFT JOIN cc_landing.data_alarms_dict dad ON da.alarm_id = dad.id
      WHERE da.inserted_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
      ORDER BY da.inserted_at DESC
      LIMIT 10
    `;

    const [rows] = await pool.execute<DatabaseAlarm[]>(query);
    
    const alarms: AlarmResponse[] = rows.map((row, index) => {
      // Extract unit name from source or use default
      let unit = 'Unknown Unit';
      if (row.source) {
        const unitMatch = row.source.match(/MoorUnit(\d+)/i);
        if (unitMatch) {
          unit = `Unit ${unitMatch[1]}`;
        }
      }

      // Extract alarm name and description from source
      let name = 'System Alarm';
      let description = 'Alarm detected';
      if (row.source) {
        const alarmMatch = row.source.match(/\/alm:(.+)$/);
        if (alarmMatch) {
          description = alarmMatch[1];
          name = description; // Use the full alarm description as the name
        }
      }

      // Determine severity based on priority: 0-diagnostics, 1-low, 2-medium, 3-high, 4-critical
      let severity: 'DIAGNOSTICS' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'DIAGNOSTICS';
      const priorityNum = parseInt(row.priority || '0');
      switch (priorityNum) {
        case 0:
          severity = 'DIAGNOSTICS';
          break;
        case 1:
          severity = 'LOW';
          break;
        case 2:
          severity = 'MEDIUM';
          break;
        case 3:
          severity = 'HIGH';
          break;
        case 4:
          severity = 'CRITICAL';
          break;
        default:
          severity = 'DIAGNOSTICS';
      }

      // Determine status based on eventtype
      let status: 'Active' | 'Acknowledged' | 'Cleared' = 'Active';
      if (row.eventtype === '1') {
        status = 'Acknowledged';
      } else if (row.eventtype === '2') {
        status = 'Cleared';
      }

      return {
        id: `${row.alarm_id}-${index}`,
        uuid: row.uuid,
        alarm_id: row.alarm_id,
        unit,
        name,
        type: name, // For backward compatibility
        description,
        severity,
        timestamp: row.eventtime_dt || row.inserted_at,
        duration: '0h', // For backward compatibility
        status,
        eventtype: row.eventtype,
        location: row.location || '1',
        category: row.category || '0'
      };
    });

    res.json({
      alarms,
      total_count: alarms.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Failed to fetch recent alarms:', error);

    // Check if it's a database connection error - fallback to sample data
    if (error instanceof Error && (
      error.message.includes('ECONNREFUSED') ||
      error.message.includes('connect ETIMEDOUT') ||
      error.message.includes('ER_BAD_DB_ERROR')
    )) {
      console.log('Database not available, using sample data from cc_landing structure');

      // Sample data based on the actual cc_landing.data_alarms structure you provided
      const sampleAlarms: AlarmResponse[] = [
        {
          id: "43-0",
          uuid: "001d3fb8-73a8-4ceb-95a9-d779ee69fe7a",
          alarm_id: "43",
          unit: "Unit 1",
          name: "U1 Warping Failed to Move Left",
          type: "Warping",
          description: "U1 Warping Failed to Move Left",
          severity: "HIGH", // priority: 1 → HIGH
          timestamp: "2025-08-01 13:18:37",
          duration: "2h 30m",
          status: "Acknowledged", // eventtype: 1 → Acknowledged
          eventtype: "1",
          location: "1",
          category: "0"
        },
        {
          id: "2-1",
          uuid: "0029380f-fcac-4640-ac53-e5c61e66e6db",
          alarm_id: "2",
          unit: "Unit 1",
          name: "U1 Stepping Failed to Couple",
          type: "Stepping",
          description: "U1 Stepping Failed to Couple",
          severity: "HIGH", // priority: 1 → HIGH
          timestamp: "2025-07-30 10:28:01",
          duration: "1h 42m",
          status: "Cleared", // eventtype: 2 → Cleared
          eventtype: "2",
          location: "1",
          category: "0"
        },
        {
          id: "62-2",
          uuid: "0029380f-fcac-4640-ac53-e5c61e66e6db",
          alarm_id: "62",
          unit: "Unit 1",
          name: "U1 Mooring Failed to Reach Vessel",
          type: "Mooring",
          description: "U1 Mooring Failed to Reach Vessel",
          severity: "HIGH", // priority: 1 → HIGH
          timestamp: "2025-07-30 10:26:02",
          duration: "5m",
          status: "Active", // eventtype: 0 → Active
          eventtype: "0",
          location: "1",
          category: "0"
        }
      ];

      res.json({
        alarms: sampleAlarms,
        total_count: sampleAlarms.length,
        timestamp: new Date().toISOString(),
        note: "Using sample data - database not accessible"
      });
    } else {
      res.status(500).json({
        error: 'Failed to fetch recent alarms from database',
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      });
    }
  }
};
