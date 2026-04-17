// ============================================================
// EDIT ALL PORTFOLIO CONTENT HERE
// ============================================================

export const PERSONAL = {
  name: 'Sulav Badal',
  title: 'Future Automation & Robotics Engineer',
  tagline: 'Building Intelligent Systems at the Edge of Hardware & Software',
  email: 'badalsulav1@gmail.com',
  github: 'https://github.com/sulav-badal',
  linkedin: 'https://linkedin.com/in/sulav-badal',
  bootLine: 'Initializing Intelligent Systems...',
};

export const ABOUT = {
  bio: `I am a future engineer focused on automation, robotics, electrical engineering, and mechatronics.
I am passionate about building intelligent systems that combine hardware, software, control logic,
sensors, and real-world engineering to solve complex problems.

My work sits at the intersection of physical systems and computational intelligence —
where machines learn to sense, decide, and act.`,
  highlights: [
    'Automation & Control Systems',
    'Embedded Systems Design',
    'Sensor-Actuator Integration',
    'Mechatronic System Architecture',
  ],
};

export const SKILLS = {
  domains: [
    'Automation',
    'Robotics',
    'Electrical Engineering',
    'Mechatronics',
    'Embedded Systems',
    'Circuit Design',
    'Sensors & Actuators',
    'Control Systems',
    'Programming',
    'Problem Solving',
  ],
  // Edit tool proficiency (0–100)
  tools: [
    { name: 'Python',             level: 85 },
    { name: 'C++',                level: 80 },
    { name: 'Arduino',            level: 90 },
    { name: 'MATLAB',             level: 75 },
    { name: 'PLCs',               level: 70 },
    { name: 'Circuit Analysis',   level: 85 },
    { name: 'Electronics',        level: 88 },
    { name: 'Microcontrollers',   level: 85 },
    { name: 'Sensor Integration', level: 80 },
    { name: 'Control Logic',      level: 78 },
    { name: 'CAD',                level: 65 },
    { name: 'Troubleshooting',    level: 90 },
  ],
};

// ============================================================
// EDIT YOUR PROJECTS HERE — add/remove objects as needed
// ============================================================
export const PROJECTS = [
  {
    id: 'conveyor',
    title: 'Smart Conveyor Automation System',
    description:
      'Designed and implemented a PLC-controlled conveyor system with sensor-based sorting, speed regulation, and real-time fault detection. Reduced manual intervention by 60%.',
    tags: ['PLC', 'Sensors', 'Automation', 'HMI'],
    status: 'Completed',
    year: '2024',
  },
  {
    id: 'robot',
    title: 'Obstacle Avoiding Robotics Platform',
    description:
      'Built an autonomous mobile robot using Arduino, ultrasonic sensors, and IR modules with a custom PID-based navigation algorithm. Achieved sub-centimeter obstacle detection accuracy.',
    tags: ['Arduino', 'C++', 'Robotics', 'PID'],
    status: 'Completed',
    year: '2024',
  },
  {
    id: 'monitoring',
    title: 'Sensor-Based Industrial Monitoring System',
    description:
      'Developed a distributed monitoring system using ESP32 microcontrollers with temperature, pressure, and vibration sensors streaming real-time data to a cloud dashboard.',
    tags: ['ESP32', 'IoT', 'Python', 'MQTT'],
    status: 'In Progress',
    year: '2025',
  },
];

export const EDUCATION = [
  {
    institution: 'University of North Texas',
    degree: "Bachelor's in Electrical Engineering",
    period: '2024 – Present',
    detail: 'Focus: Automation, Control Systems, Embedded Design',
  },
  {
    institution: 'Dallas College',
    degree: 'Associate Pathway / Transfer Program',
    period: '2022 – 2024',
    detail: 'Engineering Foundation, Mathematics, Physics',
  },
  {
    institution: 'Certification',
    degree: 'Mechatronics Certificate',
    period: '2023',
    detail: 'Integrated mechanical, electrical, and software systems',
  },
];

// ============================================================
// COLOR & THEME TOKENS — edit accent colors here
// ============================================================
export const THEME = {
  accent: '#00ffaa',        // primary cyan-green trace color
  accentAlt: '#00ccff',     // secondary blue accent
  warning: '#ffcc00',       // LED yellow
  danger: '#ff4444',        // error / power red
  bg: '#000810',            // deep background
  pcbGreen: '#0a2a1a',      // PCB substrate color
  metallic: '#1a2a3a',      // metallic surface
  emissiveStrength: 2.0,    // glow intensity multiplier (lower = subtler)
};
