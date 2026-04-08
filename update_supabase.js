
const supabaseUrl = 'https://hqzmmgfaxkqovzbcdcfl.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhxem1tZ2ZheGtxb3Z6YmNkY2ZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI2NTk2NTksImV4cCI6MjA4ODIzNTY1OX0.Qdv9EDNmawloseRaj1HaDx37XfWssc5zl-YBGcOspfg';
const fs = require('fs');

async function update() {
  try {
    const rawData = fs.readFileSync('quiz_update.json', 'utf8');
    const quizData = JSON.parse(rawData);

    console.log('Updating Supabase...');
    const response = await fetch(`${supabaseUrl}/rest/v1/quiz_data?id=eq.latest_quiz`, {
      method: 'PATCH',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        data: quizData,
        updated_at: new Date().toISOString()
      })
    });

    if (response.ok) {
      console.log('Successfully updated Supabase with 274 questions.');
    } else {
      const errorText = await response.text();
      console.error('Failed to update Supabase:', errorText);
      process.exit(1);
    }
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

update();
