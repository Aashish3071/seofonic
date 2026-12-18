-- Disposable CI database only.
do $$
begin
  assert not has_function_privilege('authenticated','public.seofonic_reserve(text,text,integer,integer)','execute');
  assert not has_table_privilege('anon','public.seofonic_operation_usage','select');
end $$;
set role service_role;
do $$
begin
  assert public.seofonic_reserve('a','analysis',1,2);
  assert not public.seofonic_reserve('a','analysis',1,2);
  assert public.seofonic_reserve('b','analysis',1,2);
  assert not public.seofonic_reserve('c','analysis',1,2);
  assert not exists(select 1 from public.seofonic_operation_usage where scope='c');
end $$;
