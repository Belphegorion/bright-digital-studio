export interface StudioService {
  id: string;
  name: string;
  desc: string;
  detail: string;
  image: string;
  imageAlt: string;
  ctaHref: string;
  ctaLabel: string;
}

export interface StudioPhoto {
  title: string;
  path: string;
  desc: string;
}

export interface WeddingFilm {
  title: string;
  subtitle: string;
  youtubeUrl: string;
  thumbnailUrl: string;
}

export interface FeaturedShowcase {
  tags: string[];
  date: string;
  name: string;
  desc: string;
  ctaLabel: string;
  ctaHref: string;
  external?: boolean;
  images: Array<{
    path: string;
    alt: string;
    variant: 'fill' | 'tall' | 'mid' | 'wide';
    parallax?: boolean;
  }>;
}

export interface ClientReview {
  author: string;
  rating: string;
  quote: string;
}

const CLOUD_BASE = 'https://res.cloudinary.com/uq05ztjx/image/upload';

export function cloudUrl(path: string, width = 900): string {
  return `${CLOUD_BASE}/w_${width},f_auto,q_auto/${path}`;
}

export const STUDIO = {
  name: 'Bright Digital Studio',
  shortName: 'BRIGHT',
  tagline: 'Best Wedding Photographer in Bhopal',
  headline: 'Memories & Royal Cinema With Bright Digital Studio',
  description:
    "Bhopal's most trusted wedding photography studio. 5.0 Rated with 1,058+ Google Reviews. Candid Indian weddings, pre-wedding films, baby shoots & events.",
  aboutText:
    'Located in the prime commercial hub of M.P. Nagar Zone 2, Bhopal, we have spent over 10+ years capturing timeless emotions and royal Indian wedding traditions.',
  rating: '5.0',
  reviewCount: '1,058+',
  addressFull:
    'Shop No.7, Amar Complex, in front of Anand Namkeen, opposite P.N.B. Bank, MP Nagar, Zone 2, Maharana Pratap Nagar, Bhopal, MP 462011',
  addressShort: 'Shop No.7, Amar Complex, MP Nagar, Zone 2, Bhopal, MP 462011',
  phoneDisplay: '+91 98275 65234',
  phoneHref: 'tel:+919827565234',
  whatsappHref: 'https://wa.me/919827565234',
  email: 'feroz.umar@gmail.com',
  emailHref: 'mailto:feroz.umar@gmail.com',
  heroBackdrop:
    'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1920&q=80',
  mapEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3662.5!2d77.434740!3d23.231751!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMjPCsDEzJzU0LjMiTiA3N8KwMjYnMDUuMSJF!5e0!3m2!1sen!2sin!4v1700000000000',
  directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=23.231751,77.434740',
  socials: {
    instagram: 'https://instagram.com/bright.digital.studio',
    facebook: 'https://www.facebook.com/share/1DCt8kfN3Z/',
    youtube: 'https://youtube.com/@brightdigitalstudio4234',
    whatsapp: 'https://wa.me/919827565234',
  },
  highlights: [
    {
      metric: '5.0 ★',
      label: 'Google Rating · 1,058+ Verified Reviews',
    },
    {
      metric: '24 HRS',
      label: 'Open 24 Hours · Urgent Late-Night Photos Available',
    },
    {
      metric: '10+ YRS',
      label: 'Capturing Royal Indian Weddings & Timeless Emotions',
    },
  ],
} as const;

export const SERVICES: StudioService[] = [
  {
    id: 'service-weddings',
    name: 'Wedding & Engagement',
    desc: 'Candid moments and traditional Indian rituals.',
    detail: 'Royal bridal portraits, pheras, varmala and timeless family heirlooms captured with quiet precision.',
    image: cloudUrl('v1790669184/01_1.jpg', 1200),
    imageAlt: 'Wedding and Engagement photography by Bright Digital Studio',
    ctaHref: '#realisations',
    ctaLabel: 'Explore recent work',
  },
  {
    id: 'service-prewedding',
    name: 'Pre-Wedding Shoots',
    desc: 'Romantic outdoor locations and visual concepts.',
    detail: 'Tailored location scouting, editorial framing and golden-hour storytelling across Bhopal and beyond.',
    image: cloudUrl('v1790669204/01_14.jpg', 1200),
    imageAlt: 'Pre-Wedding couple shoot by Bright Digital Studio',
    ctaHref: '#realisations',
    ctaLabel: 'Explore recent work',
  },
  {
    id: 'service-films',
    name: 'Cinematic Films',
    desc: '4K cinematic wedding highlights and teaser films.',
    detail: 'Color-graded 4K wedding cinema, sound-designed vows and feature films crafted for the big screen.',
    image: cloudUrl('v1790669392/01_11.jpg', 1200),
    imageAlt: '4K Cinematic wedding highlight by Bright Digital Studio',
    ctaHref: '#films',
    ctaLabel: 'Watch wedding films',
  },
  {
    id: 'service-events',
    name: 'Events & Parties',
    desc: 'Full event coverage for all celebrations.',
    detail: 'Baby & newborn shoots, milestone birthdays, sangeet nights and corporate gatherings with late-night delivery.',
    image: cloudUrl('v1790669206/01_16.jpg', 1200),
    imageAlt: 'Events and celebration coverage by Bright Digital Studio',
    ctaHref: '#contact',
    ctaLabel: 'Book your shoot',
  },
];

export const WEDDING_FILMS: WeddingFilm[] = [
  {
    title: 'Dharmesh Weds Amrita',
    subtitle: 'A Cinematic Wedding Film',
    youtubeUrl: 'https://youtu.be/3Vw2BLhmZzs',
    thumbnailUrl: 'https://img.youtube.com/vi/3Vw2BLhmZzs/maxresdefault.jpg',
  },
  {
    title: 'Cinematic Wedding Film',
    subtitle: 'Bright Digital Studio',
    youtubeUrl: 'https://youtu.be/CWKkvbPgAA8',
    thumbnailUrl: 'https://img.youtube.com/vi/CWKkvbPgAA8/maxresdefault.jpg',
  },
];

export const FEATURED_SHOWCASES: FeaturedShowcase[] = [
  {
    tags: ['Cinematic Wedding', '4K Wedding Film'],
    date: 'Featured Film',
    name: 'Dharmesh Weds Amrita',
    desc: 'Cinematic wedding rituals, candid laughter and 4K storytelling in Bhopal.',
    ctaLabel: 'Watch wedding film',
    ctaHref: 'https://youtu.be/3Vw2BLhmZzs',
    external: true,
    images: [
      { path: 'v1790669200/01_10.jpg', alt: 'Dharmesh Weds Amrita — Groom Royal Look', variant: 'fill' },
      { path: 'v1790669192/01_3.jpg', alt: 'Dharmesh Weds Amrita — Bridal Portrait', variant: 'tall', parallax: true },
      { path: 'v1790669185/01_4.jpg', alt: 'Dharmesh Weds Amrita — Couple Moments', variant: 'mid', parallax: true },
    ],
  },
  {
    tags: ['Wedding Highlight', 'Royal Portraits'],
    date: 'Signature Series',
    name: 'Shubham & Pragtishala',
    desc: 'Royal elegance, traditional ceremonies and heartfelt vows preserved frame by frame.',
    ctaLabel: 'Open full gallery',
    ctaHref: '#signature-gallery',
    images: [
      { path: 'v1790669392/01_11.jpg', alt: 'Shubham & Pragtishala — Wedding Highlight', variant: 'tall' },
      { path: 'v1790669200/01_12.jpg', alt: 'Shubham & Pragtishala — Bridal Solo', variant: 'mid', parallax: true },
      { path: 'v1790669203/01_13.jpg', alt: 'Shubham & Pragtishala — Traditional Ceremony', variant: 'wide', parallax: true },
    ],
  },
  {
    tags: ['Traditional Rituals', 'Events & Celebrations'],
    date: 'Recent Work',
    name: 'Royal Ceremonies & Celebrations',
    desc: 'Sacred vows, festive sangeet nights and cherished family portraits across MP Nagar & Bhopal.',
    ctaLabel: 'Book your date',
    ctaHref: '#contact',
    images: [
      { path: 'v1790669204/01_15.jpg', alt: 'Wedding Vows — Sacred Promise', variant: 'mid' },
      { path: 'v1790669206/01_16.jpg', alt: 'Grand Celebration — Festive Evening', variant: 'fill', parallax: true },
      { path: 'v1790669204/01_17.jpg', alt: 'Royal Couple — Forever Together', variant: 'tall', parallax: true },
    ],
  },
];

export const ALL_PHOTOS: StudioPhoto[] = [
  { title: 'Royal Wedding', path: 'v1790669184/01_1.jpg', desc: 'Bridal Elegance' },
  { title: 'Traditional Ceremony', path: 'v1790669185/01_2.jpg', desc: 'Wedding Rituals' },
  { title: 'Bridal Portrait', path: 'v1790669192/01_3.jpg', desc: 'Royal Look' },
  { title: 'Couple Moments', path: 'v1790669185/01_4.jpg', desc: 'Candid Shots' },
  { title: 'Wedding Day', path: 'v1790669185/01_5.jpg', desc: 'Special Moments' },
  { title: 'Celebration', path: 'v1790669192/01_6.jpg', desc: 'Grand Event' },
  { title: 'Latest Wedding', path: 'v1790669196/01_8.jpg', desc: 'New Shoot' },
  { title: 'Bridal Beauty', path: 'v1790669201/01_9.jpg', desc: 'Traditional' },
  { title: 'Groom Portrait', path: 'v1790669200/01_10.jpg', desc: 'Royal Look' },
  { title: 'Wedding Highlight', path: 'v1790669392/01_11.jpg', desc: 'Cinematic' },
  { title: 'Bride Solo', path: 'v1790669200/01_12.jpg', desc: 'Elegant' },
  { title: 'Ceremony', path: 'v1790669203/01_13.jpg', desc: 'Traditional' },
  { title: 'Couple Story', path: 'v1790669204/01_14.jpg', desc: 'Romantic' },
  { title: 'Wedding Vows', path: 'v1790669204/01_15.jpg', desc: 'Promise' },
  { title: 'Grand Event', path: 'v1790669206/01_16.jpg', desc: 'Celebration' },
  { title: 'Royal Couple', path: 'v1790669204/01_17.jpg', desc: 'Royal Look' },
  { title: 'Family Moments', path: 'v1790669187/01_18.jpg', desc: 'Together' },
  { title: 'Bridal Entry', path: 'v1790669185/01_19.jpg', desc: 'Grand Entry' },
  { title: 'Wedding Details', path: 'v1790669186/01_20.jpg', desc: 'Beautiful' },
  { title: 'Couple Portrait', path: 'v1790669394/01_21.jpg', desc: 'Forever' },
  { title: 'Reception', path: 'v1790669193/01_22.jpg', desc: 'Grand' },
  { title: 'Traditional Look', path: 'v1790669191/01_23.jpg', desc: 'Classic' },
  { title: 'Wedding Memories', path: 'v1790669193/01_24.jpg', desc: 'Precious' },
  { title: 'Final Moment', path: 'v1790669197/01_25.jpg', desc: 'Cherished' },
];

export const REVIEWS: ClientReview[] = [
  {
    author: 'Irshad Khan',
    rating: '★★★★★',
    quote: 'Amazing experience for our wedding. Professional and creative team!',
  },
  {
    author: 'Ayush Verma',
    rating: '★★★★★',
    quote: 'Guided through every pose, delivered beautiful high-res photos.',
  },
  {
    author: 'Abhishek Kumar Pathak',
    rating: '★★★★★',
    quote: 'Attention to detail was truly impressive. Natural and comfortable shoot.',
  },
];
