
INSERT INTO employees (employee_id, name, email, department_id, role, salary, status, employment_type, joining_date, allowed_leaves_per_month)
SELECT
  'EMP-' || LPAD((10000 + s)::text, 6, '0'),
  (ARRAY['Aarav','Vivaan','Aditya','Vihaan','Arjun','Sai','Reyansh','Ayaan','Krishna','Ishaan','Ananya','Diya','Myra','Sara','Aanya','Aadhya','Pari','Riya','Kiara','Zara','Rohan','Karan','Amit','Priya','Neha','Raj','Vikram','Pooja','Deepak','Sunita','Manish','Kavita','Rahul','Sanjay','Meera','Akash','Nisha','Gaurav','Simran','Tarun'])[1 + (s % 40)]
  || ' ' ||
  (ARRAY['Sharma','Patel','Singh','Kumar','Gupta','Verma','Joshi','Mehta','Shah','Reddy','Nair','Iyer','Das','Chatterjee','Banerjee','Pillai','Rao','Menon','Bhat','Agarwal','Mishra','Pandey','Saxena','Kapoor','Malhotra','Khanna','Bose','Sen','Dutta','Thakur'])[1 + (s % 30)],
  'emp' || (10000 + s) || '@hrflow.com',
  (ARRAY[
    'ce936783-5dda-4f71-8b74-7f059027a54a',
    'cc12368d-2732-471a-b189-b94c5df88824',
    'd9f8a05d-6cb9-43c5-a65f-ff09d62576f2',
    '8866add6-3f6c-4a94-890e-eb7342b84569',
    '4095e590-52da-4b79-887e-bed2049ecc73',
    '62de6625-a2a0-4611-9310-fc9584ab37dc'
  ]::uuid[])[1 + (s % 6)],
  (ARRAY['Employee','Senior Employee','Team Lead','Employee','Employee','Senior Employee'])[1 + (s % 6)],
  (30000 + (s % 70000))::numeric,
  CASE WHEN s % 50 = 0 THEN 'inactive' ELSE 'active' END,
  CASE WHEN s % 10 = 0 THEN 'Part-time' WHEN s % 20 = 0 THEN 'Contract' ELSE 'Full-time' END,
  ('2020-01-01'::date + (s % 1800) * INTERVAL '1 day')::date,
  2
FROM generate_series(1, 10000) AS s;
