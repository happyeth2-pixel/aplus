/**
 * Stock photography used on the public site. All photos are from Unsplash under the
 * Unsplash License (free to use; attribution appreciated, and we give it on /credits and
 * next to each photo). These are illustrative photos — they do NOT show our tutors,
 * students or offices, and the site must never caption them as if they did.
 */
import type { StaticImageData } from 'next/image'
import teacherChildren from '../../public/images/teacher-children.jpg'
import teacherClass from '../../public/images/teacher-class.jpg'
import boyPaper from '../../public/images/boy-paper.jpg'
import childrenRoom from '../../public/images/children-room.jpg'
import kidsBench from '../../public/images/kids-bench.jpg'
import books from '../../public/images/books.jpg'
import addisDay from '../../public/images/addis-day.jpg'
import addisLake from '../../public/images/addis-lake.jpg'
import addisNight from '../../public/images/addis-night.jpg'

export type Photo = { src: StaticImageData; alt: string; author: string; authorUrl: string; url: string }

const p = (src: StaticImageData, alt: string, author: string, handle: string, url: string): Photo => ({
  src,
  alt,
  author,
  authorUrl: `https://unsplash.com/@${handle}?utm_source=aplus&utm_medium=referral`,
  url: `${url}?utm_source=aplus&utm_medium=referral`,
})

export const PHOTOS = {
  teacherChildren: p(teacherChildren, 'A teacher reading with a group of pupils in a classroom', 'Emmanuel Ikwuegbu', 'emmages', 'https://unsplash.com/photos/VC6MGt9ZoBA'),
  teacherClass: p(teacherClass, 'A teacher explaining a lesson to students', 'David Geneugelijk', 'davidgeneugelijk', 'https://unsplash.com/photos/CXa6E3krENE'),
  boyPaper: p(boyPaper, 'A smiling schoolboy at his desk with his worksheet', 'Ben White', 'benwhitephotography', 'https://unsplash.com/photos/83tkHLPgg2Q'),
  childrenRoom: p(childrenRoom, 'Pupils at their desks in a classroom', 'Annie Spratt', 'anniespratt', 'https://unsplash.com/photos/OIuCXxx08yg'),
  kidsBench: p(kidsBench, 'Students raising their hands to answer a question', 'Emmanuel Ikwuegbu', 'emmages', 'https://unsplash.com/photos/M-4lFg1Xfag'),
  books: p(books, 'Books on a wall shelf', 'Vladimir Mokry', 'vmokry', 'https://unsplash.com/photos/G-4wX5tZNuE'),
  addisDay: p(addisDay, 'A city skyline on a cloudy day', 'Hawi Getachew', 'hawi_getachew', 'https://unsplash.com/photos/r3JBHwlRFMI'),
  addisLake: p(addisLake, 'City towers reflected in still water', 'Yohannes Minas', 'yohannesminas', 'https://unsplash.com/photos/YPLosSc3w6A'),
  addisNight: p(addisNight, 'A city skyline at night', 'Abenezer Shewaga', 'abenezer_shewaga', 'https://unsplash.com/photos/WMB-Fb5LHeg'),
} satisfies Record<string, Photo>

export const ALL_PHOTOS: Photo[] = Object.values(PHOTOS)
