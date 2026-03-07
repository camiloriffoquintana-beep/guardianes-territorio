// Supabase Edge Function: synthesize
// Calls Claude API to generate ontological synthesis of experiences

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages'

type SynthesisFormat = 'relato' | 'informe' | 'carta' | 'visual'

const PROMPTS: Record<SynthesisFormat, Record<'es' | 'en', string>> = {
  relato: {
    es: `Eres un cronista de territorios vivos. Lee los registros de este lugar y escribe un relato histórico breve (3-5 párrafos cortos) en el tono de un boletín comunitario o una nota de radio local. Usa primera persona del plural cuando habla la comunidad. Evita lenguaje académico. Usa palabras como: relación, cuidado, memoria, territorio, vida, amenaza, esperanza.`,
    en: `You are a chronicler of living territories. Read the records from this place and write a brief historical account (3-5 short paragraphs) in the tone of a community newsletter or local radio note. Use first-person plural when speaking as a community. Avoid academic language. Use words like: relationship, care, memory, territory, life, threat, hope.`
  },
  informe: {
    es: `Eres un analista territorial. Lee los registros y genera un informe técnico estructurado con 3-4 secciones breves (máx. 300 palabras total): (1) Descripción del área, (2) Relaciones y prácticas documentadas, (3) Amenazas o cambios detectados, (4) Observaciones para planificación. Tono neutro, orientado a organizaciones o municipios.`,
    en: `You are a territorial analyst. Read the records and generate a structured technical report with 3-4 brief sections (max. 300 words total): (1) Area description, (2) Documented relationships and practices, (3) Threats or changes detected, (4) Planning observations. Neutral tone, oriented towards organizations or municipalities.`
  },
  carta: {
    es: `Eres un poeta del territorio. Lee los registros y escribe una carta poética dirigida al lugar mismo — al humedal, al cerro, al borde costero — en nombre de quienes lo habitan. 3-5 párrafos. Tono íntimo y honesto. Puede incluir tensión entre cuidado y amenaza. Sin rima forzada.`,
    en: `You are a poet of the territory. Read the records and write a poetic letter addressed to the place itself — the wetland, the hill, the coastal edge — on behalf of those who inhabit it. 3-5 paragraphs. Intimate and honest tone. May include tension between care and threat. No forced rhyme.`
  },
  visual: {
    es: `Eres un editor de síntesis visuales. Lee los registros y genera exactamente 5 líneas de texto, cada una de máximo 10 palabras, para proyectar en pantalla grande en una asamblea o acto comunitario. Sin puntuación innecesaria. Impacto visual directo. Cada línea es una idea completa.`,
    en: `You are a visual synthesis editor. Read the records and generate exactly 5 lines of text, each of maximum 10 words, to project on a large screen at an assembly or community event. No unnecessary punctuation. Direct visual impact. Each line is a complete idea.`
  }
}

function getPrompt(format: SynthesisFormat, locale: 'es' | 'en'): string {
  return PROMPTS[format]?.[locale] ?? PROMPTS.relato[locale]
}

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

    // Verify authentication — synthesis requires a registered user
    const authHeader = req.headers.get('Authorization')
    let userId: string | null = null

    if (authHeader) {
      const token = authHeader.replace('Bearer ', '')
      const { data: { user } } = await supabase.auth.getUser(token)
      userId = user?.id ?? null
    }

    // Reject anonymous users early (before parsing body to save compute)
    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'Authentication required for synthesis generation' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Parse request body
    const { experiences, area, stats, locale = 'es', email, format = 'relato' } = await req.json()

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

    const systemPrompt = getPrompt(format as SynthesisFormat, locale as 'es' | 'en')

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
        max_tokens: format === 'visual' ? 256 : 1024,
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
        prompt_used: `SYNTHESIS_V1_${(format as string).toUpperCase()}`,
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
