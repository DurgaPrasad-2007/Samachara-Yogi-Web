
-- Create update_updated_at function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Regions table
CREATE TABLE public.regions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.regions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Regions are publicly readable" ON public.regions FOR SELECT USING (true);

-- Editions table (newspaper titles like Sakshi, Eenadu)
CREATE TABLE public.editions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  region_id UUID NOT NULL REFERENCES public.regions(id) ON DELETE CASCADE,
  logo_url TEXT,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.editions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Editions are publicly readable" ON public.editions FOR SELECT USING (true);
CREATE TRIGGER update_editions_updated_at BEFORE UPDATE ON public.editions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Pages table (individual newspaper page images per date)
CREATE TABLE public.pages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  edition_id UUID NOT NULL REFERENCES public.editions(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL,
  publish_date DATE NOT NULL,
  image_url TEXT NOT NULL,
  thumbnail_url TEXT,
  width INTEGER,
  height INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Pages are publicly readable" ON public.pages FOR SELECT USING (true);
CREATE UNIQUE INDEX idx_pages_edition_date_page ON public.pages(edition_id, publish_date, page_number);

-- Cropped sections table (auto-detected article regions)
CREATE TABLE public.cropped_sections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  page_id UUID NOT NULL REFERENCES public.pages(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  x INTEGER NOT NULL,
  y INTEGER NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  label TEXT,
  share_slug TEXT UNIQUE DEFAULT gen_random_uuid()::text,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.cropped_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Cropped sections are publicly readable" ON public.cropped_sections FOR SELECT USING (true);

-- Storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('newspaper-pages', 'newspaper-pages', true);
INSERT INTO storage.buckets (id, name, public) VALUES ('cropped-sections', 'cropped-sections', true);

-- Storage policies
CREATE POLICY "Newspaper pages are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'newspaper-pages');
CREATE POLICY "Authenticated users can upload newspaper pages" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'newspaper-pages' AND auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can delete newspaper pages" ON storage.objects FOR DELETE USING (bucket_id = 'newspaper-pages' AND auth.role() = 'authenticated');

CREATE POLICY "Cropped sections are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'cropped-sections');
CREATE POLICY "Authenticated users can upload cropped sections" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'cropped-sections' AND auth.role() = 'authenticated');

-- Admin insert/update/delete policies (authenticated users = admin)
CREATE POLICY "Admin can insert regions" ON public.regions FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin can update regions" ON public.regions FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Admin can delete regions" ON public.regions FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Admin can insert editions" ON public.editions FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin can update editions" ON public.editions FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Admin can delete editions" ON public.editions FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Admin can insert pages" ON public.pages FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin can update pages" ON public.pages FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Admin can delete pages" ON public.pages FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Admin can insert cropped sections" ON public.cropped_sections FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin can update cropped sections" ON public.cropped_sections FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Admin can delete cropped sections" ON public.cropped_sections FOR DELETE USING (auth.role() = 'authenticated');

-- Seed regions
INSERT INTO public.regions (name, slug, description) VALUES
  ('Andhra Pradesh', 'ap', 'Telugu newspapers from Andhra Pradesh'),
  ('Telangana', 'telangana', 'Telugu newspapers from Telangana');
