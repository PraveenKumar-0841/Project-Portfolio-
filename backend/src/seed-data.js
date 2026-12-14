// Initial portfolio content. The backend writes this into MongoDB the first
// time it starts with an empty database. After that, MongoDB is the source of
// truth and everything is edited from /admin. The frontend also uses this file
// as an offline fallback while the API is waking up.

const seed = {
  profile: {
    name: 'Praveen Kumar S',
    shortName: 'Praveen',
    title: 'AI & Computer Vision Engineer',
    roles: ['Computer Vision Engineer', 'ECE Engineer', 'Full-Stack AI Developer', 'RF & IoT Innovator'],
    currentRole: 'Research Intern @ Acrophase, IIT Madras',
    availability: 'Open to AI/ML, computer vision & software roles',
    tagline:
      'I build real-time AI systems that see and measure motion, from markerless pose estimation to deployed full-stack platforms, grounded in electronics and RF engineering.',
    about:
      'Electronics and Communication Engineering graduate from SRM Easwari Engineering College (CGPA 8.52). I work across computer vision, machine learning, full-stack development and RF/antenna design. At Acrophase, IIT Madras, I built ACRO-SYNC, a real-time markerless motion-capture platform for athlete assessment using MediaPipe, OpenCV, FastAPI, React and WebSockets. I hold a patent filing (ID 202641017990A) for an Antipodal Vivaldi Antenna for non-invasive breast cancer detection, and I have deployed ML applications on AWS.',
    location: 'Chennai, Tamil Nadu, India',
    email: 'praveenkumar092005@gmail.com',
    phone: '+91 9360477935',
    linkedin: 'https://linkedin.com/in/praveenkumar-s2005',
    github: 'https://github.com/PraveenKumariitm',
    website: '',
    photo: '/avatar.svg',
    languages: 'English · Tamil',
  },

  stats: [
    { value: '8.52', suffix: '', label: 'B.E. CGPA', sublabel: 'Electronics & Communication', color: '' },
    { value: '1', suffix: '', label: 'Patent Filed', sublabel: 'ID 202641017990A', color: '' },
    { value: '33', suffix: '', label: 'Pose Landmarks', sublabel: 'Real-time tracking', color: '' },
    { value: '90', suffix: '%+', label: 'CNN Accuracy', sublabel: 'Tumour tissue classification', color: '' },
    { value: '4', suffix: '', label: 'Certifications', sublabel: 'Oracle · Cisco · NPTEL', color: '' },
    { value: '2', suffix: '', label: 'Internships', sublabel: 'incl. IIT Madras', color: '' },
  ],

  experience: [
    {
      role: 'Research Intern',
      company: 'Acrophase – Sports and Athlete Management Center, IIT Madras',
      location: 'Chennai',
      period: 'July 2026 – Present',
      type: 'Computer Vision',
      points: [
        'Working under the leadership of Prof. Dr. Mohanasankar Sivaprakasam, IIT Madras.',
        'Developed ACRO-SYNC, a real-time markerless motion-capture platform using Python, MediaPipe BlazePose, OpenCV, FastAPI, React and WebSockets for athlete movement assessment.',
        'Engineered 33-landmark pose estimation and motion analysis for joint-angle computation, Range of Motion (ROM), repetition detection, confidence estimation and temporal motion segmentation.',
        'Integrated the motion-intelligence engine with a FastAPI backend and React frontend over WebSockets for real-time frame processing, live metric streaming, session management and assessment results.',
        'Researched and evaluated pose-estimation and motion-analysis techniques to improve tracking robustness and assessment reliability for sports and rehabilitation applications.',
      ],
      color: '',
    },
    {
      role: 'Intern Trainee',
      company: 'Airports Authority of India (AAI)',
      location: 'Chennai',
      period: 'Dec 2024 – Jan 2025',
      type: 'Airport Electronics',
      points: [
        'Trained under the guidance of the Air Traffic Controller Unit, AAI Chennai region.',
        'Managed Self Baggage Drop (SBD) and PAVA systems, ensuring seamless passenger processing.',
        'Supported FIDS operations for real-time flight information delivery.',
        'Gained hands-on experience in ATC infrastructure, signal coordination and airport electronic systems.',
      ],
      color: '',
    },
  ],

  projects: [
    {
      name: 'ACRO-SYNC',
      subtitle: 'Real-time markerless motion capture & athlete assessment',
      category: 'Computer Vision',
      badge: 'IIT Madras · Acrophase',
      description:
        'Real-time computer-vision platform for markerless athlete motion analysis with live joint-angle, ROM and repetition metrics streamed to a React dashboard.',
      details:
        'A motion-intelligence engine built on MediaPipe BlazePose tracks 33 body landmarks per frame and computes joint angles, Range of Motion, repetition counts, confidence scores and temporal motion segments.\nThe engine runs behind a FastAPI backend; frames and live metrics stream over WebSockets to a React frontend with session management and assessment results for sports and rehabilitation use.',
      highlights: ['33-landmark pose estimation', 'Joint-angle & ROM analysis', 'Repetition detection & confidence scoring', 'Live WebSocket metric streaming'],
      tech: ['Python', 'MediaPipe', 'OpenCV', 'FastAPI', 'React', 'WebSockets'],
      metric: '33',
      metricLabel: 'Landmarks',
      github: '',
      demo: '',
      paper: '',
      images: [],
      featured: true,
      color: '',
    },
    {
      name: 'Antipodal Vivaldi Antenna',
      subtitle: 'Non-invasive breast cancer detection',
      category: 'RF & AI',
      badge: 'Patent ID 202641017990A',
      description:
        'Dual-band Antipodal Vivaldi Antenna with CST-simulated breast phantoms, paired with a CNN that classifies healthy, benign and malignant tissue.',
      details:
        'Designed a dual-band Antipodal Vivaldi Antenna and simulated breast phantoms in CST Studio for non-invasive tumour detection.\nTrained a TensorFlow CNN on the simulated responses, achieving over 90% accuracy in classifying healthy, benign and malignant tissue.',
      highlights: ['Dual-band antenna design', 'CST breast-phantom simulation', 'CNN accuracy > 90%', 'Patent filed'],
      tech: ['CST Studio', 'TensorFlow', 'CNN', 'Python', 'RF Design'],
      metric: '90%+',
      metricLabel: 'Accuracy',
      github: '',
      demo: '',
      paper: '',
      images: [],
      featured: true,
      color: '',
    },
    {
      name: 'RF Signal Prediction App',
      subtitle: 'Cloud-based real-time telecom simulation',
      category: 'Cloud & ML',
      badge: 'AWS EC2',
      description:
        'ML-powered telecom simulation deployed on AWS EC2 for real-time RF parameter tuning and coverage prediction.',
      details:
        'A Scikit-learn model predicts RF signal behaviour and coverage from tunable parameters.\nServed through a Streamlit interface deployed on AWS EC2, so users can adjust parameters and see coverage predictions in real time.',
      highlights: ['Real-time RF parameter tuning', 'Coverage prediction', 'Deployed on AWS EC2'],
      tech: ['Python', 'Scikit-learn', 'Streamlit', 'AWS EC2'],
      metric: 'Live',
      metricLabel: 'On AWS',
      github: '',
      demo: '',
      paper: '',
      images: [],
      featured: true,
      color: '',
    },
    {
      name: 'RFID Energy Harvesting IoT',
      subtitle: 'Battery-less IoT system',
      category: 'IoT & Hardware',
      badge: 'Energy Harvesting',
      description:
        'Battery-less IoT prototype powered by harvested RFID energy, optimised for smart traffic and home automation with autonomous sensing.',
      details:
        'Harvests RF energy from RFID signals to power sensing nodes without batteries.\nOptimised for smart-traffic and home-automation scenarios where nodes sense and act autonomously.',
      highlights: ['Battery-less operation', 'RFID energy harvesting', 'Smart traffic & home automation'],
      tech: ['RFID', 'IoT', 'Embedded Systems', 'Sensors'],
      metric: '0',
      metricLabel: 'Batteries',
      github: '',
      demo: '',
      paper: '',
      images: [],
      featured: false,
      color: '',
    },
  ],

  publications: [
    {
      title: 'Design of Antipodal Vivaldi Antenna for Non-Invasive Breast Cancer Detection',
      venue: 'Indian Patent Office · Patent ID 202641017990A',
      year: '2026',
      status: 'Filed',
      link: '',
      color: '',
    },
  ],

  skills: [
    { title: 'Programming & CS', items: ['Python', 'Data Structures & Algorithms', 'Git', 'GitHub'], color: '' },
    { title: 'ML & Computer Vision', items: ['Scikit-learn', 'TensorFlow', 'OpenCV', 'MediaPipe', 'NumPy', 'Pandas', 'Matplotlib', 'Data Preprocessing', 'Regression & Classification', 'Model Evaluation', 'ML Deployment'], color: '' },
    { title: 'Backend & Frontend', items: ['FastAPI', 'REST APIs', 'WebSockets', 'React', 'Postman', 'Streamlit'], color: '' },
    { title: 'Database & Cloud', items: ['MySQL', 'AWS EC2', 'AWS IAM', 'AWS S3', 'Firebase'], color: '' },
    { title: 'DevOps & Tools', items: ['CI/CD Concepts', 'Jenkins (Basic)', 'Kubernetes (Basic)'], color: '' },
    { title: 'OS & Electronics', items: ['Linux (Ubuntu)', 'Windows', 'CST Studio', 'RF & Antenna Design', 'IoT'], color: '' },
  ],

  education: [
    {
      institution: 'SRM Easwari Engineering College',
      degree: 'B.E. Electronics and Communication Engineering',
      location: 'Ramapuram, Chennai',
      period: 'Nov 2022 – Mar 2026',
      score: 'CGPA 8.52 / 10',
      details: [],
    },
  ],

  achievements: [
    { title: 'Patent Filed – Antipodal Vivaldi Antenna', detail: 'Non-invasive breast cancer detection, Patent ID 202641017990A.', year: '2026', images: [], color: '' },
    { title: 'Oracle Cloud Infrastructure Foundations Associate', detail: 'Certification by Oracle.', year: 'Jan 2026', images: [], color: '' },
    { title: 'Python Essentials 1', detail: 'Certification by Cisco Networking Academy.', year: 'Sep 2025', images: [], color: '' },
    { title: 'Cisco CCNA – Networking Basics', detail: 'Certification by Cisco.', year: 'Aug 2025', images: [], color: '' },
    { title: 'Leadership & Team Effectiveness', detail: 'NPTEL certification.', year: 'May 2025', images: [], color: '' },
  ],

  leadership: [],

  resume: {
    mode: 'generated', // 'generated' | 'custom' | 'pdf'
    html: '',
    pdfFileId: '',
    pdfName: '',
  },
}

export default seed
