// Supabase Edge Function: synthesize
// Calls Claude API to generate ontological synthesis of experiences

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages'

const SYNTHESIS_PROMPT_ES = `
Eres un intérprete de experiencias territoriales. Tu tarea es leer los registros de un área geográfica y generar una síntesis que capture la relación entre las personas y ese lugar.

Escribe 3-5 oraciones en español sencillo. Usa un tono cálido pero honesto.

Identifica:
- Qué tipo de relación tienen las personas con este lugar
- Si hay prácticas de cuidado o conexión
- Si hay amenazas o conflictos
- Si hay memoria histórica del lugar

Evita palabras académicas como: ontología, epistemología, paradigma, ensamblaje, metabolismo.
Usa palabras como: relación, conexión, cuidado, defensa, memoria, territorio, vida, amenaza, esperanza.
`

const SYNTHESIS_PROMPT_EN = `
You are an interpreter of territorial experiences. Your task is to read the records from a geographic area and generate a synthesis that captures the relationship between people and that place.

Write 3-5 sentences in simple English. Use a warm but honest tone.

Identify:
- What type of relationship people have with this place
- If there are care practices or connection
- If there are threats or conflicts
- If there is historical memory of the place

Avoid academic words like: ontology, epistemology, paradigm, assemblage, metabolism.
Use words like: relationship, connection, care, defense, memory, territory, life, threat, hope.
`

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Get Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const anthropicApiKey = Deno.env.get('ANTHROPIC_API_KEY')

    if (!anthropicApiKey) {
      throw new Error('ANTHROPIC_API_KEY not configured')
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Verify authentication (optional - allow anonymous with email)
    const authHeader = req.headers.get('Authorization')
    let userId: string | null = null

    if (authHeader) {
      const token = authHeader.replace('Bearer ', '')
      const { data: { user } } = await supabase.auth.getUser(token)
      userId = user?.id ?? null
    }

    // Parse request body
    const { experiences, area, stats, locale = 'es', email } = await req.json()

    if (!experiences || !Array.isArray(experiences) || experiences.length === 0) {
      throw new Error('No experiences provided')
    }

    // Check rate limit
    const { data: allowed } = await supabase.rpc('check_synthesis_rate_limit', {
      p_user_id: userId,
      p_email: email ?? null
    })

    if (!allowed) {
      return new Response(
        JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Prepare experiences text
    const experiencesText = experiences.map((exp: {
      category: string
      emotion: string
      description: string
      temporalityType: string
      temporalityEpoch?: string
      comparisonText?: string
    }) => {
      let text = `[${exp.category}] (${exp.emotion}): ${exp.description}`
      if (exp.temporalityEpoch) {
        text += ` (${exp.temporalityEpoch})`
      }
      if (exp.comparisonText) {
        text += ` — Antes: ${exp.comparisonText}`
      }
      return text
    }).join('\n')

    const systemPrompt = locale === 'es' ? SYNTHESIS_PROMPT_ES : SYNTHESIS_PROMPT_EN

    const userPrompt = `
Área: Centro en (${area.centerLat?.toFixed(4)}, ${area.centerLng?.toFixed(4)})
Total de registros: ${stats.total}

Registros:
${experiencesText}

Genera la síntesis:
`

    // Call Claude API
    const response = await fetch(ANTHROPIC_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': anthropicApiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: systemPrompt,
        messages: [{
          role: 'user',
          content: userPrompt
        }]
      })
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Claude API error: ${error}`)
    }

    const claudeResponse = await response.json()
    const resultText = claudeResponse.content?.[0]?.text ?? ''
    const tokensUsed = claudeResponse.usage?.output_tokens ?? 0

    // Save synthesis to database
    const { data: synthesis, error: dbError } = await supabase
      .from('syntheses')
      .insert({
        user_id: userId,
        email: userId ? null : email,
        area_bounds: area,
        area_center_lat: area.centerLat,
        area_center_lng: area.centerLng,
        experience_ids: experiences.map((e: { id: string }) => e.id),
        experience_count: stats.total,
        categories_summary: stats.byCategory,
        emotions_summary: stats.byEmotion,
        prompt_used: 'SYNTHESIS_V1',
        result_text: resultText,
        model_version: 'claude-sonnet-4-20250514',
        tokens_used: tokensUsed,
        locale
      })
      .select('id')
      .single()

    if (dbError) {
      console.error('Failed to save synthesis:', dbError)
    }

    // Log anonymous request if applicable
    if (!userId && email) {
      await supabase.from('anonymous_requests').insert({
        email,
        request_type: 'synthesis',
        area_bounds: area,
        experience_count: stats.total
      })
    }

    return new Response(
      JSON.stringify({
        synthesis: resultText,
        id: synthesis?.id ?? null
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Synthesis error:', error)
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Synthesis failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
