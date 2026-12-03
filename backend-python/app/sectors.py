"""
Classificação de ações por setor (regra de negócio, não é IA).

Usamos uma tabela fixa com tickers conhecidos da B3. Tickers fora da tabela
são marcados como "Não classificado".

Antes desta refatoração, tickers desconhecidos recebiam um setor INVENTADO
(escolhido por hash do ticker), o que podia apontar uma concentração de risco
que não existe. Para classificar qualquer ativo com precisão, o próximo passo
é integrar uma base de mercado que informe o setor (ex.: B3, brapi.dev).
"""

UNCLASSIFIED = "Não classificado"

KNOWN_SECTORS: dict[str, str] = {
    # Petróleo, gás e combustíveis
    "PETR3": "Petróleo e Gás",
    "PETR4": "Petróleo e Gás",
    "PRIO3": "Petróleo e Gás",
    "RECV3": "Petróleo e Gás",
    "BRAV3": "Petróleo e Gás",
    "UGPA3": "Petróleo e Gás",
    "VBBR3": "Petróleo e Gás",
    "CSAN3": "Petróleo e Gás",
    # Mineração e siderurgia
    "VALE3": "Mineração",
    "CMIN3": "Mineração",
    "BRAP4": "Mineração",
    "CSNA3": "Mineração e Siderurgia",
    "GGBR4": "Mineração e Siderurgia",
    "GOAU4": "Mineração e Siderurgia",
    "USIM5": "Mineração e Siderurgia",
    # Bancos e serviços financeiros
    "ITUB3": "Bancos",
    "ITUB4": "Bancos",
    "BBDC3": "Bancos",
    "BBDC4": "Bancos",
    "BBAS3": "Bancos",
    "SANB11": "Bancos",
    "BPAC11": "Bancos",
    "ITSA3": "Bancos",
    "ITSA4": "Bancos",
    "B3SA3": "Bolsa e Serviços Financeiros",
    "BBSE3": "Seguros",
    "CXSE3": "Seguros",
    "PSSA3": "Seguros",
    # Varejo e consumo
    "MGLU3": "Varejo",
    "LREN3": "Varejo",
    "AMER3": "Varejo",
    "BHIA3": "Varejo",
    "ASAI3": "Varejo",
    "CRFB3": "Varejo",
    "AZZA3": "Varejo",
    "RADL3": "Saúde",
    "ABEV3": "Bebidas e Consumo",
    "NTCO3": "Bebidas e Consumo",
    # Alimentos e agro
    "JBSS3": "Alimentos",
    "BRFS3": "Alimentos",
    "MRFG3": "Alimentos",
    "BEEF3": "Alimentos",
    "SMTO3": "Agronegócio",
    "SLCE3": "Agronegócio",
    # Industrial
    "WEGE3": "Industrial",
    "EMBR3": "Industrial",
    "RAPT4": "Industrial",
    # Energia elétrica e saneamento
    "ELET3": "Energia Elétrica",
    "ELET6": "Energia Elétrica",
    "CPFE3": "Energia Elétrica",
    "EQTL3": "Energia Elétrica",
    "EGIE3": "Energia Elétrica",
    "TAEE11": "Energia Elétrica",
    "CMIG4": "Energia Elétrica",
    "CPLE6": "Energia Elétrica",
    "ENEV3": "Energia Elétrica",
    "SBSP3": "Saneamento",
    "CSMG3": "Saneamento",
    # Papel e celulose
    "SUZB3": "Papel e Celulose",
    "KLBN11": "Papel e Celulose",
    # Locação, logística e transporte
    "RENT3": "Locações",
    "RAIL3": "Logística e Transporte",
    "CCRO3": "Logística e Transporte",
    "MOTV3": "Logística e Transporte",
    "AZUL4": "Aviação",
    "GOLL4": "Aviação",
    # Tecnologia e telecom
    "TOTS3": "Tecnologia",
    "POSI3": "Tecnologia",
    "LWSA3": "Tecnologia",
    "VIVT3": "Telecomunicações",
    "TIMS3": "Telecomunicações",
    # Saúde
    "HAPV3": "Saúde",
    "RDOR3": "Saúde",
    "FLRY3": "Saúde",
    "HYPE3": "Saúde",
    # Imobiliário e shoppings
    "CYRE3": "Construção e Imobiliário",
    "MRVE3": "Construção e Imobiliário",
    "EZTC3": "Construção e Imobiliário",
    "MULT3": "Shoppings",
    "ALOS3": "Shoppings",
    # Educação
    "COGN3": "Educação",
    "YDUQ3": "Educação",
    # Químicos
    "BRKM5": "Químicos",
    # ETFs (índices amplos)
    "BOVA11": "ETF de Índice",
    "IVVB11": "ETF de Índice",
    "SMAL11": "ETF de Índice",
}


def classify_sector(ticker: str) -> str:
    """Retorna o setor conhecido do ticker ou "Não classificado"."""
    normalized = ticker.strip().upper().removesuffix(".SA")
    return KNOWN_SECTORS.get(normalized, UNCLASSIFIED)
