-- Add policy to allow drivers to access rider profiles for rides they are involved in
CREATE POLICY "profiles_select_for_drivers" ON public.profiles FOR SELECT USING (
  auth.uid() IN (SELECT user_id FROM public.drivers) AND 
  id IN (SELECT rider_id FROM public.rides WHERE driver_id IN (SELECT id FROM public.drivers WHERE user_id = auth.uid()))
);
