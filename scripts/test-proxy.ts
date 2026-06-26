async function main() {
  const imageUrl = 'https://pub-ef719d68ea8e4b21b4e2515025c33929.r2.dev/pages/1777875426331-v1hm3fz-page-2.jpg'
  const proxyUrl = `http://localhost:3000/api/media-proxy?url=${encodeURIComponent(imageUrl)}`
  
  console.log('Fetching R2 direct url via proxy:', proxyUrl)
  try {
    const res = await fetch(proxyUrl)
    console.log('Response status:', res.status)
    console.log('Headers:', Object.fromEntries(res.headers.entries()))
    if (!res.ok) {
      const text = await res.text()
      console.log('Error body:', text)
    } else {
      console.log('Success fetching from proxy!')
    }
  } catch (error) {
    console.error('Fetch error:', error)
  }
}

main()
