/**
 * Scraper Demonstration
 * 
 * This demo shows the scraper working with real HTML structures
 * and demonstrates the various capabilities implemented in Phase 6.
 */

const cheerio = require('cheerio')

// Import mock HTML templates from our test file
const { MOCK_HTML_TEMPLATES } = require('./scraper.test.js')

/**
 * Simple scraper demo function that mimics the real implementation
 */
async function demoScraper(url, html) {
  console.log(`\n🔍 Scraping: ${url}`)
  console.log('━'.repeat(60))
  
  try {
    const $ = cheerio.load(html)
    
    // Extract title
    const titleSelectors = ['#productTitle', 'h1', '.product-title']
    let title = ''
    for (const selector of titleSelectors) {
      const element = $(selector).first()
      if (element.length > 0) {
        title = element.text().trim()
        console.log(`📝 Title found with selector "${selector}": ${title}`)
        break
      }
    }
    
    // Extract price
    const priceSelectors = ['.a-offscreen', '.price', '.cost']
    let price = null
    let priceText = ''
    for (const selector of priceSelectors) {
      const element = $(selector).first()
      if (element.length > 0) {
        priceText = element.text().trim()
        console.log(`💰 Price text found with selector "${selector}": "${priceText}"`)
        
        // Parse price
        const cleaned = priceText.replace(/[$£€¥₹]/g, '').replace(/[^\d.,]/g, '').trim()
        if (cleaned) {
          let normalized = cleaned
          
          // Handle different price formats
          if (cleaned.includes(',') && cleaned.includes('.')) {
            const lastComma = cleaned.lastIndexOf(',')
            const lastPeriod = cleaned.lastIndexOf('.')
            
            if (lastPeriod < lastComma) {
              // European format: 2.499,00
              normalized = cleaned.replace(/\./g, '').replace(',', '.')
              console.log(`   🇪🇺 European format detected: ${cleaned} → ${normalized}`)
            } else {
              // US format: 2,499.00
              normalized = cleaned.replace(/,/g, '')
              console.log(`   🇺🇸 US format detected: ${cleaned} → ${normalized}`)
            }
          } else if (cleaned.includes(',')) {
            const parts = cleaned.split(',')
            if (parts.length === 2 && parts[1].length <= 2) {
              normalized = cleaned.replace(',', '.')
              console.log(`   💱 Decimal comma format: ${cleaned} → ${normalized}`)
            } else {
              normalized = cleaned.replace(/,/g, '')
              console.log(`   🔢 Thousands separator: ${cleaned} → ${normalized}`)
            }
          }
          
          price = parseFloat(normalized)
          console.log(`   ✅ Parsed price: ${price}`)
          break
        }
      }
    }
    
    // Extract image
    const imageSelectors = ['#landingImage', '.product-image', '.main-image img', 'img']
    let imageUrl = null
    for (const selector of imageSelectors) {
      const element = $(selector).first()
      if (element.length > 0) {
        const src = element.attr('src')
        if (src && src.startsWith('http')) {
          imageUrl = src
          console.log(`🖼️  Image found with selector "${selector}": ${imageUrl}`)
          break
        }
      }
    }
    
    const domain = new URL(url).hostname.replace('www.', '')
    
    console.log('\n📊 Extraction Results:')
    console.log(`   Store: ${domain}`)
    console.log(`   Title: ${title || '❌ Not found'}`)
    console.log(`   Price: ${price !== null ? `$${price}` : '❌ Not found'}`)
    console.log(`   Image: ${imageUrl ? '✅ Found' : '❌ Not found'}`)
    
    return {
      title,
      price,
      imageUrl,
      store: domain,
      success: true
    }
    
  } catch (error) {
    console.log(`❌ Scraping failed: ${error.message}`)
    return {
      title: '',
      price: null,
      imageUrl: null,
      store: 'unknown',
      success: false,
      error: error.message
    }
  }
}

/**
 * Run scraper demonstration with different HTML structures
 */
async function runDemo() {
  console.log('🕷️ Scraper Demonstration - Phase 6 Implementation')
  console.log('='.repeat(65))
  
  // Demo 1: Amazon-style product
  await demoScraper(
    'https://www.amazon.com/product/123',
    MOCK_HTML_TEMPLATES.amazon
  )
  
  // Demo 2: Generic e-commerce site
  await demoScraper(
    'https://shop.example.com/product/456',
    MOCK_HTML_TEMPLATES.generic
  )
  
  // Demo 3: European price format
  await demoScraper(
    'https://store.example.eu/macbook',
    MOCK_HTML_TEMPLATES.europeanFormat
  )
  
  // Demo 4: Complex price with thousands separator
  await demoScraper(
    'https://luxury.example.com/watch',
    MOCK_HTML_TEMPLATES.complexPrice
  )
  
  // Demo 5: Incomplete data
  await demoScraper(
    'https://incomplete.example.com/product',
    MOCK_HTML_TEMPLATES.incompleteData
  )
  
  console.log('\n🎯 Demonstration Summary:')
  console.log('━'.repeat(60))
  console.log('✅ Multi-site compatibility (Amazon, generic, European)')
  console.log('✅ Price format handling (US: $1,234.56, EU: 1.234,56€)')
  console.log('✅ Fallback selector strategies for different HTML structures')
  console.log('✅ Graceful handling of missing/incomplete data')
  console.log('✅ Domain detection and store identification')
  console.log('\n🚀 Phase 6 Core Scraper Logic: COMPLETE')
}

// Run demo if executed directly
if (require.main === module) {
  runDemo().catch(console.error)
}

module.exports = { demoScraper, runDemo }