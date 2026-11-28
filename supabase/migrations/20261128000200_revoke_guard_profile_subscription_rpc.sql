-- Trigger functions are invoked by PostgreSQL triggers; they do not need
-- to be callable as public PostgREST RPC endpoints.
REVOKE ALL ON FUNCTION public.guard_profile_subscription_fields() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guard_profile_subscription_fields() FROM anon;
REVOKE ALL ON FUNCTION public.guard_profile_subscription_fields() FROM authenticated;
