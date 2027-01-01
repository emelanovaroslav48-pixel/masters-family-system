-- PUBLIC grants are inherited by anon unless explicitly revoked.
revoke execute on function public.current_member_rank() from public, anon;
