-- Update course title, description, price and publish status before opening checkout.
insert into public.courses(slug,title,description,price_minor,currency,published)
values('ai-content-mastery','AI Content Mastery','A practical AI-powered content creation masterclass.',750000,'NGN',true)
on conflict(slug) do update set title=excluded.title,description=excluded.description,currency='NGN';
-- Add actual lesson rows and video asset keys after uploading course content.
