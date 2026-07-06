interface Props {
  params: Promise<{ tenant: string }>;
}

const TenantPage = async ({ params }: Props) => {
	const { tenant } = await params;

  // Fetch subscription tier details from your backend using the tenant slug
  // const tenantData = await fetchTenantData(tenant);

	return (
		<>
			<h1>Welcome to {tenant} page</h1>
		</>
	)
}
export default TenantPage

