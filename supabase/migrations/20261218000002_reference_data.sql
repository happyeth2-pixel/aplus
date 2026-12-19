-- Reference data and default settings. Everything here is editable in the
-- admin dashboard. No tutors, reviews or testimonials are created here.

insert into public.grades (name, name_am, level, sort_order) values
  ('KG', 'መዋዕለ ሕፃናት', 'kg', 0),
  ('Grade 1', '1ኛ ክፍል', 'primary', 1),
  ('Grade 2', '2ኛ ክፍል', 'primary', 2),
  ('Grade 3', '3ኛ ክፍል', 'primary', 3),
  ('Grade 4', '4ኛ ክፍል', 'primary', 4),
  ('Grade 5', '5ኛ ክፍል', 'primary', 5),
  ('Grade 6', '6ኛ ክፍል', 'primary', 6),
  ('Grade 7', '7ኛ ክፍል', 'middle', 7),
  ('Grade 8', '8ኛ ክፍል', 'middle', 8),
  ('Grade 9', '9ኛ ክፍል', 'secondary', 9),
  ('Grade 10', '10ኛ ክፍል', 'secondary', 10),
  ('Grade 11', '11ኛ ክፍል', 'secondary', 11),
  ('Grade 12', '12ኛ ክፍል', 'secondary', 12),
  ('International curriculum', 'ዓለም አቀፍ ሥርዓተ ትምህርት', 'other', 20);

insert into public.subjects (name, name_am, category, sort_order) values
  ('Mathematics', 'ሂሳብ', 'core', 1),
  ('English', 'እንግሊዝኛ', 'language', 2),
  ('Amharic', 'አማርኛ', 'language', 3),
  ('Afaan Oromo', 'አፋን ኦሮሞ', 'language', 4),
  ('General Science', 'አጠቃላይ ሳይንስ', 'science', 5),
  ('Environmental Science', 'አካባቢ ሳይንስ', 'science', 6),
  ('Physics', 'ፊዚክስ', 'science', 7),
  ('Chemistry', 'ኬሚስትሪ', 'science', 8),
  ('Biology', 'ባዮሎጂ', 'science', 9),
  ('Social Studies', 'ማኅበራዊ ሳይንስ', 'social', 10),
  ('History', 'ታሪክ', 'social', 11),
  ('Geography', 'ጂኦግራፊ', 'social', 12),
  ('Citizenship', 'ሥነ ዜጋ', 'social', 13),
  ('Economics', 'ኢኮኖሚክስ', 'social', 14),
  ('ICT / Computer', 'አይሲቲ', 'tech', 15),
  ('Reading & Phonics', 'ንባብ', 'early', 16),
  ('Grade 6 Regional Exam Prep', '6ኛ ክፍል ፈተና ዝግጅት', 'exam', 20),
  ('Grade 8 Regional Exam Prep', '8ኛ ክፍል ፈተና ዝግጅት', 'exam', 21),
  ('Grade 12 National Exam Prep', '12ኛ ክፍል ብሔራዊ ፈተና ዝግጅት', 'exam', 22),
  ('SAT / IGCSE', 'SAT / IGCSE', 'exam', 23);

insert into public.locations (name, name_am, sort_order) values
  ('Addis Ketema', 'አዲስ ከተማ', 1),
  ('Akaky Kaliti', 'አቃቂ ቃሊቲ', 2),
  ('Arada', 'አራዳ', 3),
  ('Bole', 'ቦሌ', 4),
  ('Gullele', 'ጉለሌ', 5),
  ('Kirkos', 'ቂርቆስ', 6),
  ('Kolfe Keranio', 'ኮልፌ ቀራኒዮ', 7),
  ('Lemi Kura', 'ለሚ ኩራ', 8),
  ('Lideta', 'ልደታ', 9),
  ('Nifas Silk-Lafto', 'ንፋስ ስልክ ላፍቶ', 10),
  ('Yeka', 'የካ', 11);

insert into public.settings (key, value, is_public, description) values
  ('site', jsonb_build_object(
      'name', 'A Plus Tutors',
      'tagline', 'Trusted home tutors for every Ethiopian family',
      'phone', '',
      'whatsapp', '',
      'telegram', '',
      'email', '',
      'address', 'Addis Ababa, Ethiopia',
      'office_hours', 'Mon – Sat, 8:30 AM – 6:00 PM',
      'callback_promise', 'We call you back within 24 hours'
   ), true, 'Brand, contact numbers and office details'),
  ('registration', jsonb_build_object(
      'tutor_applications_open', true,
      'tutor_self_registration', true,
      'tutor_fee_enabled', false,
      'tutor_fee_amount', 0,
      'parent_registration_open', true,
      'parent_fee_enabled', false,
      'parent_fee_amount', 0,
      'guest_requests_enabled', true,
      'max_guest_requests_per_phone_per_day', 3
   ), true, 'Who can register and whether it costs money'),
  ('business', jsonb_build_object(
      'placement_fee_enabled', false,
      'placement_fee_amount', 0,
      'commission_type', 'percent',
      'commission_value', 15,
      'trial_lesson_enabled', true,
      'trial_lesson_free', true,
      'replacement_enabled', true,
      'referral_enabled', false,
      'referral_reward_amount', 0
   ), false, 'Commission and business rules (private)'),
  ('pricing', jsonb_build_object(
      'currency', 'ETB',
      'intro', 'Fees depend on grade, subject, number of sessions and location. We confirm the exact fee with you by phone before tutoring starts.',
      'tiers', jsonb_build_array(
        jsonb_build_object('name', 'KG – Grade 4', 'from', 0, 'unit', 'per month', 'description', 'Reading, writing, numeracy and homework support.'),
        jsonb_build_object('name', 'Grade 5 – Grade 8', 'from', 0, 'unit', 'per month', 'description', 'All subjects including regional exam preparation.'),
        jsonb_build_object('name', 'Grade 9 – Grade 12', 'from', 0, 'unit', 'per month', 'description', 'Subject specialists and national exam preparation.')
      ),
      'show_tutor_rates', true
   ), true, 'Pricing page content (0 = "Call for price")'),
  ('policies', jsonb_build_object(
      'trial', 'Your first lesson can be a trial. If you are not satisfied, tell us and we will not charge for the trial.',
      'replacement', 'If a tutor is not the right fit, request a replacement at any time. We will propose another verified tutor.',
      'cancellation', 'You may cancel with one week''s notice. Lessons already given are payable.',
      'refund', 'Fees paid for lessons that were not delivered are refunded or credited after verification by our office.',
      'safety', 'Every tutor is interviewed, and their identity and education documents are checked before their profile goes live.'
   ), true, 'Trust, refund and cancellation policies shown publicly'),
  ('home', jsonb_build_object(
      'hero_title', 'The right home tutor for your child — verified, matched and supported.',
      'hero_subtitle', 'We interview and verify every tutor, match them to your child''s grade and needs, and stay with you after lessons begin.',
      'announcement', ''
   ), true, 'Homepage text');

insert into public.faqs (question, answer, category, sort_order) values
  ('How do I find a tutor?', 'Browse our verified tutors or send a request with your child''s grade, subjects and location. Our team will call you, discuss your needs and propose a suitable tutor.', 'parents', 1),
  ('Do I need an account?', 'No. You can browse tutors and send a request without an account. An account lets you save tutors, track requests and see payments.', 'parents', 2),
  ('Can I contact a tutor directly?', 'Tutor phone numbers are not shown publicly. The agency arranges every placement so that we can verify, support and follow up on every tutor.', 'parents', 3),
  ('How are tutors verified?', 'We interview each applicant, check their identity document and education certificates, and record a guarantor before their profile is published.', 'safety', 4),
  ('Is there a trial lesson?', 'Yes, where trial lessons are offered we arrange a first lesson so you can decide whether the tutor is the right fit.', 'parents', 5),
  ('What if I am not happy with the tutor?', 'Call or WhatsApp us and request a replacement. We will propose another tutor.', 'parents', 6),
  ('How do I pay?', 'After you confirm a tutor, we tell you the fee and payment options (bank transfer, mobile money or cash at our office). Every payment is checked by our office before it is confirmed.', 'payments', 7),
  ('How can I become a tutor?', 'When applications are open, create a tutor account, complete your profile and upload your documents. Our team reviews every application.', 'tutors', 8);
