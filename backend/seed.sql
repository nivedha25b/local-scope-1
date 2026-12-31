-- Hospital contact numbers are from the official district listings:
-- https://cuddalore.nic.in/public-utility-category/hospitals/
-- https://chennai.nic.in/public-utility-category/hospitals/
-- Emergency numbers 112, 100, 101, and 108 were supplied by the project owner.

insert into public.services (name, category, description, phone_number, city)
select seed.name, seed.category, seed.description, seed.phone_number, seed.city
from (
  values
    ('Unified Emergency Helpline', 'Emergency', 'India-wide emergency number.', '112', null::text),
    ('National Police Emergency', 'Emergency', 'India-wide police emergency number.', '100', null::text),
    ('National Fire Emergency', 'Emergency', 'India-wide fire emergency number.', '101', null::text),
    ('National Ambulance Emergency', 'Emergency', 'India-wide ambulance emergency number.', '108', null::text),

    ('Police Emergency - Thittagudi', 'Police', 'Police emergency contact for Thittagudi.', '100', 'Thittagudi'),
    ('Fire Emergency - Thittagudi', 'Fire', 'Fire emergency contact for Thittagudi.', '101', 'Thittagudi'),
    ('Ambulance Emergency - Thittagudi', 'Ambulance', 'Ambulance emergency contact for Thittagudi.', '108', 'Thittagudi'),
    ('Government Hospital, Thittagudi', 'Hospital', 'Government Hospital listed by Cuddalore District Administration.', '04143-255206', 'Thittagudi'),

    ('Police Emergency - Vriddhachalam', 'Police', 'Police emergency contact for Vriddhachalam.', '100', 'Vriddhachalam'),
    ('Fire Emergency - Vriddhachalam', 'Fire', 'Fire emergency contact for Vriddhachalam.', '101', 'Vriddhachalam'),
    ('Ambulance Emergency - Vriddhachalam', 'Ambulance', 'Ambulance emergency contact for Vriddhachalam.', '108', 'Vriddhachalam'),
    ('Government Hospital, Virudhachalam', 'Hospital', 'Government Hospital listed by Cuddalore District Administration.', '04143-230325', 'Vriddhachalam'),

    ('Police Emergency - Cuddalore', 'Police', 'Police emergency contact for Cuddalore.', '100', 'Cuddalore'),
    ('Fire Emergency - Cuddalore', 'Fire', 'Fire emergency contact for Cuddalore.', '101', 'Cuddalore'),
    ('Ambulance Emergency - Cuddalore', 'Ambulance', 'Ambulance emergency contact for Cuddalore.', '108', 'Cuddalore'),
    ('Government Head Quarters Hospital, Cuddalore', 'Hospital', 'Government hospital listed by Cuddalore District Administration.', '04142-230052', 'Cuddalore'),

    ('Police Emergency - Chennai', 'Police', 'Police emergency contact for Chennai.', '100', 'Chennai'),
    ('Fire Emergency - Chennai', 'Fire', 'Fire emergency contact for Chennai.', '101', 'Chennai'),
    ('Ambulance Emergency - Chennai', 'Ambulance', 'Ambulance emergency contact for Chennai.', '108', 'Chennai'),
    ('Government General Hospital, Chennai', 'Hospital', 'Government hospital listed by Chennai District Administration.', '044-25305000', 'Chennai'),

    ('Government Hospital for Thoracic Medicine, Cuddalore', 'Hospital', 'Government Hospital for Thoracic Medicine, Capperhills, Cuddalore.', '04142-235182', 'Cuddalore'),
    ('Government Kilpauk Hospital, Chennai', 'Hospital', 'Government hospital listed by Chennai District Administration.', '044-28364951', 'Chennai'),
    ('Government Hospital for Thoracic Medicine, Tambaram', 'Hospital', 'Government hospital listed by Chennai District Administration.', '044-22418450', 'Chennai'),
    ('Government Kasturba Hospital for Women, Chennai', 'Hospital', 'Government hospital listed by Chennai District Administration.', '044-28545449', 'Chennai'),
    ('Government Multi Super Speciality Hospital, Chennai', 'Hospital', 'Government hospital listed by Chennai District Administration.', '044-25666000', 'Chennai')
) as seed(name, category, description, phone_number, city)
where not exists (
  select 1
  from public.services as existing
  where lower(existing.name) = lower(seed.name)
    and existing.city is not distinct from seed.city
);
