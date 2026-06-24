import type { CvDocument } from '../types/cv'

/** Bundled CV pre-created on first launch (fresh install). */
export const defaultCv: CvDocument = {
  header: {
    fullName: 'RAVAD NADAM',
    title: 'Software Engineer',
    contactItems: [
      { id: 'contact-email', text: 'nadam.ravad@outlook.com', link: 'mailto:nadam.ravad@outlook.com' },
      { id: 'contact-phone', text: '0963200462', link: '' },
      { id: 'contact-github', text: 'github.com/RavadN', link: 'https://github.com/RavadN' },
      { id: 'contact-location', text: 'Beirut, Mount Lebanon, Lebanon', link: '' },
    ],
  },
  sections: [
    {
      id: 'section-summary',
      header: 'SUMMARY',
      enabled: true,
      subSections: [
        {
          id: 'sub-summary',
          type: 'paragraph',
          text: 'Software engineer with a strong foundation in full-stack development, system design, and applied AI. Experienced in building scalable web applications, real-time systems, and data-driven solutions. Currently focused on developing intelligent software products that combine robust engineering with practical machine learning.',
        },
      ],
    },
    {
      id: 'section-projects',
      header: 'PROJECTS',
      enabled: true,
      subSections: [
        {
          id: 'sub-project-1',
          type: 'entry',
          title: 'ElderSense: AI-Powered Elderly Monitoring and Alert System',
          date: 'September 2025',
          context: "Bachelor's Degree Senior Project.",
          bullets: [
            'Developed a real-time monitoring system using computer vision and sensor data to detect falls and abnormal behavior.',
            'Built a full-stack web dashboard with React and Node.js for caregivers to view alerts and activity logs.',
            'Integrated machine learning models for pose estimation and activity recognition using Python and TensorFlow.',
            'Deployed on edge devices with optimized inference for low-latency alert generation.',
          ],
        },
      ],
    },
  ],
}
