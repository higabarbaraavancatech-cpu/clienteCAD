// IMPORTAÇÕES DAS BIBLIOTECAS MÓDULO DO FIREBASE (SDK v12.16.0)
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js"; // Importa a função de inicialização do Firebase App
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js"; // Importa funções para autenticação do Firebase Auth
import { getFirestore, collection, addDoc, doc, updateDoc, deleteDoc, getDocs, query, where } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js"; // Importa funções do banco de dados Cloud Firestore

// CONFIGURAÇÃO DO FIREBASE (FORNECIDA)
const firebaseConfig = { // Objeto contendo as chaves de acesso ao seu projeto Firebase
    apiKey: "AIzaSyCLFycbJmWnGAQwThkTlDjC9xXqYckhd6A", // Chave de API única da aplicação
    authDomain: "clientecad-73e4f.firebaseapp.com", // Domínio para gerenciamento de autenticação
    projectId: "clientecad-73e4f", // Identificador do seu projeto no Firebase
    storageBucket: "clientecad-73e4f.firebasestorage.app", // Bucket para armazenamento de arquivos
    messagingSenderId: "838518187707", // ID para envio de mensagens push
    appId: "1:838518187707:web:5e70d84bc82a71ab3b6b9e" // Identificador da aplicação web no Firebase
}; // Fim do objeto de configuração

// INICIALIZAÇÃO DOS SERVIÇOS DO FIREBASE
const app = initializeApp(firebaseConfig); // Inicializa a aplicação com as configurações passadas
const auth = getAuth(app); // Obtém a instância do serviço de autenticação
const db = getFirestore(app); // Obtém a instância do banco de dados Cloud Firestore

// VARIÁVEIS DE ESTADO GLOBAL DA APLICAÇÃO
let currentDocType = 'CPF'; // Guarda o tipo de documento selecionado (padrão: CPF)
let webcamStream = null; // Armazena a referência da transmissão da webcam para possibilitar encerramento
let currentPhotoBase64 = ''; // Armazena o conteúdo Base64 da foto capturada ou carregada

// CAPTURA DOS ELEMENTOS DA INTERFAZ DOM PARA MANIPULAÇÃO
const authContainer = document.getElementById('auth-container'); // Container da tela de login
const appContainer = document.getElementById('app-container'); // Container da aplicação principal
const loginForm = document.getElementById('login-form'); // Formulário da tela de autenticação
const authError = document.getElementById('auth-error'); // Elemento de texto para exibição de erros no login
const btnLogout = document.getElementById('btn-logout'); // Botão para encerrar sessão de usuário
const clientForm = document.getElementById('client-form'); // Formulário principal de cadastro do cliente
const clientIdInput = document.getElementById('client-id'); // Campo oculto para armazenar o ID Firestore no modo edição
const clientNameInput = document.getElementById('client-name'); // Campo de entrada para o nome do cliente
const clientDocInput = document.getElementById('client-doc'); // Campo de entrada para o número do documento
const docLabel = document.getElementById('doc-label'); // Rótulo descritivo do documento selecionado
const clientEmailInput = document.getElementById('client-email'); // Campo de entrada do e-mail do cliente
const clientCepInput = document.getElementById('client-cep'); // Campo de entrada para o CEP do cliente
const clientStreetInput = document.getElementById('client-street'); // Campo de entrada do logradouro/rua
const clientNumberInput = document.getElementById('client-number'); // Campo de entrada do número da residência
const clientComplementInput = document.getElementById('client-complement'); // Campo de entrada para complemento de endereço
const clientNeighborhoodInput = document.getElementById('client-neighborhood'); // Campo de entrada para o bairro
const clientCityInput = document.getElementById('client-city'); // Campo de entrada para a cidade
const clientUfInput = document.getElementById('client-uf'); // Campo de entrada do Estado/UF
const clientsTbody = document.getElementById('clients-tbody'); // Corpo da tabela para renderização dos clientes
const photoFileInput = document.getElementById('photo-file'); // Campo de upload de arquivos para imagem
const photoPreview = document.getElementById('photo-preview'); // Elemento <img> para renderização do preview da foto
const webcamVideo = document.getElementById('webcam-video'); // Elemento <video> para stream em tempo real da webcam
const photoCanvas = document.getElementById('photo-canvas'); // Elemento <canvas> usado no snapshot da imagem
const btnOpenWebcam = document.getElementById('btn-open-webcam'); // Botão acionador da inicialização da câmera
const btnCaptureWebcam = document.getElementById('btn-capture-webcam'); // Botão acionador para congelar imagem da câmera
const btnCreate = document.getElementById('btn-create'); // Botão para execução da criação de cadastro
const btnUpdate = document.getElementById('btn-update'); // Botão para execução da edição de cadastro
const btnCancel = document.getElementById('btn-cancel'); // Botão para abortar a alteração e limpar o formulário

// MONITORAMENTO DO ESTADO DE AUTENTICAÇÃO DO USUÁRIO
onAuthStateChanged(auth, (user) => { // Executado automaticamente quando o status de login é alterado no Firebase
    if (user) { // Verifica se há uma sessão de usuário autenticada ativa
        authContainer.classList.add('hidden'); // Oculta a tela de login
        appContainer.classList.remove('hidden'); // Revela a interface principal da aplicação
        loadClients(); // Carrega a listagem de clientes salvos do Firestore
    } else { // Caso o usuário esteja desconectado
        authContainer.classList.remove('hidden'); // Revela a tela de autenticação
        appContainer.classList.add('hidden'); // Esconde o painel do sistema para proteger o acesso
    } // Fim da checagem do estado do usuário
}); // Fim do listener do estado de autenticação

// LÓGICA DE AUTENTICAÇÃO E LOGIN DE USUÁRIOS
loginForm.addEventListener('submit', async (e) => { // Listener ativado na tentativa de login
    e.preventDefault(); // Impede o recarregamento automático da página
    const email = document.getElementById('login-email').value; // Obtém o e-mail digitado
    const password = document.getElementById('login-password').value; // Obtém a senha informada
    authError.textContent = ''; // Reseta qualquer mensagem de erro anterior

    try { // Bloco de tentativa para comunicação com o serviço de autenticação
        await signInWithEmailAndPassword(auth, email, password); // Realiza o login com o Firebase Auth
        loginForm.reset(); // Limpa os campos do formulário de login após o sucesso
    } catch (error) { // Captura eventuais erros retornados na autenticação
        authError.textContent = 'Falha na autenticação: Verifique e-mail e senha.'; // Exibe texto amigável de erro
    } // Fim do bloco de captura de exceções
}); // Fim do evento de submit de login

// LÓGICA DE ENCERRAMENTO DE SESSÃO (LOGOUT)
btnLogout.addEventListener('click', () => { // Listener do evento do botão de logout
    signOut(auth); // Finaliza a sessão do usuário ativo no Firebase
}); // Fim do evento de logout

// SELEÇÃO E MÁSCARAS DE ENTRADA DOS TIPOS DE DOCUMENTO
document.querySelectorAll('.doc-btn').forEach(button => { // Percorre todos os botões da classe doc-btn
    button.addEventListener('click', (e) => { // Registra escutador de cliques para alternância de documento
        document.querySelectorAll('.doc-btn').forEach(btn => btn.classList.remove('active')); // Desmarca visualmente os outros botões
        e.target.classList.add('active'); // Aplica destaque visual ao botão clicado
        currentDocType = e.target.getAttribute('data-doc'); // Atualiza a variável global com o documento escolhido (CPF/RG/CNH)
        docLabel.textContent = `${currentDocType}:`; // Atualiza o rótulo do campo com a sigla escolhida
        clientDocInput.value = ''; // Limpa o conteúdo digitado no campo para evitar formatação incorreta
        applyDocMask(); // Executa a reconfiguração da máscara dinâmica no campo
    }); // Fim da ação de clique
}); // Fim da iteração dos botões

// APLICAÇÃO DE MÁSCARA DINÂMICA DE DOCUMENTOS
clientDocInput.addEventListener('input', applyDocMask); // Executa a máscara a cada novo caractere digitado

function applyDocMask() { // Função responsável por reformatar os caracteres do documento
    let value = clientDocInput.value.replace(/\D/g, ''); // Remove qualquer caractere que não seja número

    if (currentDocType === 'CPF') { // Aplica regras de formatação para CPF
        clientDocInput.maxLength = 14; // Define tamanho limite do CPF formatado (000.000.000-00)
        value = value.replace(/(\d{3})(\d)/, '$1.$2'); // Adiciona primeiro ponto após 3 dígitos
        value = value.replace(/(\d{3})(\d)/, '$1.$2'); // Adiciona segundo ponto após mais 3 dígitos
        value = value.replace(/(\d{3})(\d{1,2})$/, '$1-$2'); // Adiciona hífen antes dos dois últimos dígitos
    } else if (currentDocType === 'RG') { // Aplica regras de formatação para RG
        clientDocInput.maxLength = 12; // Define tamanho limite do RG formatado (00.000.000-0)
        value = value.replace(/(\d{2})(\d)/, '$1.$2'); // Adiciona primeiro ponto após 2 dígitos
        value = value.replace(/(\d{3})(\d)/, '$1.$2'); // Adiciona segundo ponto após 3 dígitos
        value = value.replace(/(\d{3})(\d{1})$/, '$1-$2'); // Adiciona hífen antes do digito verificador
    } else if (currentDocType === 'CNH') { // Aplica regras de formato para CNH
        clientDocInput.maxLength = 11; // CNH aceita até 11 dígitos numéricos
    } // Fim dos fluxos condicionais de documento

    clientDocInput.value = value; // Atualiza o campo input com o valor limpo e reformatado
} // Fim da função applyDocMask

// INTEGRAÇÃO COM A API VIACEP PARA ENDEREÇAMENTO AUTOMÁTICO
clientCepInput.addEventListener('input', async (e) => { // Escuta entrada no campo de CEP
    let value = e.target.value.replace(/\D/g, ''); // Garante retenção apenas de caracteres numéricos
    if (value.length > 5) { // Formata o visual do CEP inserindo o hífen
        value = value.replace(/^(\d{5})(\d)/, '$1-$2'); // Insere o hífen após o quinto dígito
    } // Fim do ajuste de formato do CEP
    e.target.value = value; // Reescreve a máscara no campo

    if (value.replace(/\D/g, '').length === 8) { // Dispara requisição caso existam exatos 8 números
        try { // Tentativa de busca dos dados de endereço na API externa
            const response = await fetch(`https://viacep.com.br/ws/${value.replace(/\D/g, '')}/json/`); // Faz o fetch dos dados do CEP
            const data = await response.json(); // Converte a resposta recebida em JSON
            if (!data.erro) { // Garante que a API não retornou flag de CEP inexistente
                clientStreetInput.value = data.logradouro; // Preenche o campo de rua com o retorno
                clientNeighborhoodInput.value = data.bairro; // Preenche o campo do bairro com o retorno
                clientCityInput.value = data.localidade; // Preenche a cidade com o retorno da API
                clientUfInput.value = data.uf; // Preenche o Estado (UF) com o retorno
                clientNumberInput.focus(); // Direciona o foco para digitação manual do número
            } else { // Caso o CEP digitado não seja encontrado
                alert('CEP não encontrado na base de dados.'); // Notifica o usuário sobre a ausência do CEP
            } // Fim do teste de erro da API
        } catch (err) { // Trata falha na conexão com a API
            console.error('Erro na requisição da API ViaCEP:', err); // Registra falha de rede no console
        } // Fim do tratamento da requisição
    } // Fim da checagem de 8 dígitos
}); // Fim do listener do CEP

// MANIPULAÇÃO DA FOTO: ARQUIVO LOCAL (CONVERSÃO BASE64)
photoFileInput.addEventListener('change', (e) => { // Listener acionado ao selecionar arquivo local
    const file = e.target.files[0]; // Captura a referência do primeiro arquivo selecionado
    if (file) { // Se o arquivo foi selecionado corretamente
        const reader = new FileReader(); // Cria instância da classe FileReader para leitura do arquivo
        reader.onload = function (event) { // Callback executado quando a leitura do arquivo for finalizada
            currentPhotoBase64 = event.target.result; // Salva o resultado formatado em Base64 na variável global
            photoPreview.src = currentPhotoBase64; // Define a imagem carregada no elemento de preview
            stopWebcam(); // Garante o desligamento da webcam se estiver aberta
        }; // Fim da callback de leitura
        reader.readAsDataURL(file); // Lê o arquivo e codifica seu conteúdo no padrão Data URL Base64
    } // Fim da verificação do arquivo
}); // Fim do evento de upload local

// MANIPULAÇÃO DA FOTO: CAPTURA DIRECTA VIA WEBCAM (HTML5 MEDIADEVICES)
btnOpenWebcam.addEventListener('click', async () => { // Listener para acionamento da webcam
    try { // Inicia tentativa de obtenção de permissão da câmera do usuário
        webcamStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); // Solicita acesso ao dispositivo de vídeo
        webcamVideo.srcObject = webcamStream; // Conecta a transmissão da câmera ao elemento <video>
        webcamVideo.classList.remove('hidden'); // Exibe o container de exibição da transmissão ao vivo
        photoPreview.classList.add('hidden'); // Esconde a imagem de preview durante a captura
        btnCaptureWebcam.classList.remove('hidden'); // Habilita e mostra botão de tirar foto
    } catch (err) { // Tratamento de negativa de acesso ou indisponibilidade da câmera
        alert('Não foi possível acessar a câmera do dispositivo.'); // Notifica o usuário sobre a falha de acesso
    } // Fim da tentativa de acesso à webcam
}); // Fim do evento de abertura da webcam

btnCaptureWebcam.addEventListener('click', () => { // Listener do acionamento da captura de frame da webcam
    const context = photoCanvas.getContext('2d'); // Obtém o contexto de renderização 2D do elemento Canvas
    photoCanvas.width = webcamVideo.videoWidth; // Ajusta a largura do canvas de acordo com o vídeo
    photoCanvas.height = webcamVideo.videoHeight; // Ajusta a altura do canvas de acordo com o vídeo
    context.drawImage(webcamVideo, 0, 0, photoCanvas.width, photoCanvas.height); // Desenha o frame atual do vídeo dentro do Canvas

    currentPhotoBase64 = photoCanvas.toDataURL('image/png'); // Extrai a imagem do canvas codificada em Base64 PNG
    photoPreview.src = currentPhotoBase64; // Atualiza a fonte do preview da imagem

    stopWebcam(); // Desliga a transmissão da câmera após a captura
}); // Fim da captura da foto

function stopWebcam() { // Função utilitária para parar a transmissão do vídeo da câmera
    if (webcamStream) { // Verifica se há uma transmissão ativa
        webcamStream.getTracks().forEach(track => track.stop()); // Interrompe todas as faixas da transmissão da câmera
        webcamStream = null; // Zera a variável de controle da transmissão
    } // Fim da checagem da transmissão
    webcamVideo.classList.add('hidden'); // Oculta o elemento do vídeo na página
    photoPreview.classList.remove('hidden'); // Volta a exibir o elemento de imagem
    btnCaptureWebcam.classList.add('hidden'); // Oculta o botão de captura
} // Fim da função stopWebcam

// OPERAÇÕES DO BANCO DE DADOS (CRUD - CREATE, READ, UPDATE, DELETE)

// 1. CADASTRAR CLIENTE (CREATE)
btnCreate.addEventListener('click', async () => { // Escuta o clique do botão "Cadastrar"
    if (!validateForm()) return; // Valida os campos obrigatórios e cancela execução se inválidos

    const clientData = getFormData(); // Extrai os dados informados nos campos do formulário
    try { // Bloco de tentativa de persistência dos dados
        await addDoc(collection(db, "clientes"), clientData); // Insere novo documento no Firestore dentro da coleção "clientes"
        alert('Cliente cadastrado com sucesso!'); // Exibe confirmação de cadastro concluído
        resetForm(); // Limpa todos os campos do formulário para novo uso
        loadClients(); // Atualiza a tabela recarregando a listagem
    } catch (error) { // Captura falhas na escrita no banco de dados
        console.error("Erro ao salvar cliente no Firestore: ", error); // Registra o erro no console do desenvolvedor
    } // Fim do tratamento de erros do Firestore
}); // Fim do cadastro do cliente

// 2. BUSCAR E RENDERIZAR CLIENTES (READ)
async function loadClients(querySnapshot = null) { // Função para carregar e desenhar clientes na tabela
    clientsTbody.innerHTML = ''; // Limpa as linhas atuais da tabela antes de desenhar

    try { // Inicia bloco de leitura dos dados do banco
        if (!querySnapshot) { // Se não foi passada uma busca tratada prévia
            querySnapshot = await getDocs(collection(db, "clientes")); // Lê todos os clientes da coleção no Firestore
        } // Fim da validação da consulta

        querySnapshot.forEach((docSnap) => { // Itera sobre cada cliente encontrado no banco de dados
            const client = docSnap.data(); // Extrai o objeto JavaScript do documento retornado
            const id = docSnap.id; // Extrai a chave/ID única gerada automaticamente pelo Firestore

            const tr = document.createElement('tr'); // Cria o elemento HTML de linha de tabela (tr)
            tr.innerHTML = ` 
        <td><img src="${client.foto || 'https://via.placeholder.com/40'}" class="client-thumb" alt="Foto"></td> <!-- Renderiza foto em miniatura -->
        <td>${client.nome}</td> <!-- Renderiza o nome completo -->
        <td>${client.tipoDoc}: ${client.doc}</td> <!-- Renderiza o tipo e o número do documento -->
        <td>${client.email}</td> <!-- Renderiza o e-mail -->
        <td>${client.cidade}/${client.uf}</td> <!-- Renderiza cidade e estado agregados -->
        <td class="no-print"> <!-- Célula de ações com classe para ocultar no relatório impresso -->
          <button class="btn warning btn-edit" data-id="${id}">Editar</button> <!-- Botão para acionar edição do registro -->
          <button class="btn danger btn-delete" data-id="${id}">Excluir</button> <!-- Botão para deletar registro -->
          <button class="btn info btn-print-single" data-id="${id}">Imprimir</button> <!-- Botão para impressão individual -->
        </td>
      `; // Fim do template de linha

            clientsTbody.appendChild(tr); // Adiciona a nova linha preenchida no corpo da tabela
        }); // Fim do loop de inserção de linhas

        bindTableButtons(); // Associa os eventos de clique aos botões das linhas criadas
    } catch (error) { // Tratamento de erro na leitura
        console.error("Erro ao carregar clientes do banco de dados: ", error); // Exibe detalhes no console
    } // Fim da tentativa de leitura
} // Fim da função loadClients

// VINCULAÇÃO DE EVENTOS AOS BOTÕES DINÂMICOS DA TABELA
function bindTableButtons() { // Função para atribuir eventos após a renderização da tabela
    document.querySelectorAll('.btn-edit').forEach(btn => { // Para cada botão de edição
        btn.addEventListener('click', (e) => editClient(e.target.getAttribute('data-id'))); // Registra evento de edição vinculando o ID
    }); // Fim dos botões de edição

    document.querySelectorAll('.btn-delete').forEach(btn => { // Para cada botão de deleção
        btn.addEventListener('click', (e) => deleteClient(e.target.getAttribute('data-id'))); // Registra evento de exclusão vinculando o ID
    }); // Fim dos botões de exclusão

    document.querySelectorAll('.btn-print-single').forEach(btn => { // Para cada botão de impressão individual
        btn.addEventListener('click', (e) => printSingleClient(e.target.getAttribute('data-id'))); // Registra evento de impressão única
    }); // Fim dos botões de impressão individual
} // Fim da vinculação de botões

// PREPARAÇÃO DO FORMULÁRIO PARA EDICÃO (READ BY ID)
async function editClient(id) { // Função para recuperar os dados e preencher o formulário para alteração
    const snapshot = await getDocs(collection(db, "clientes")); // Lê clientes no Firestore
    snapshot.forEach(docSnap => { // Procura o cliente correspondente ao ID clicado
        if (docSnap.id === id) { // Se encontrar a ID desejada
            const client = docSnap.data(); // Copia os dados do cliente
            clientIdInput.value = id; // Define o ID do cliente no campo oculto do formulário
            clientNameInput.value = client.nome; // Preenche o campo nome
            clientEmailInput.value = client.email; // Preenche o campo e-mail
            clientDocInput.value = client.doc; // Preenche o documento
            clientCepInput.value = client.cep; // Preenche o CEP
            clientStreetInput.value = client.street; // Preenche a rua
            clientNumberInput.value = client.number; // Preenche o número
            clientComplementInput.value = client.complement; // Preenche o complemento
            clientNeighborhoodInput.value = client.neighborhood; // Preenche o bairro
            clientCityInput.value = client.city; // Preenche a cidade
            clientUfInput.value = client.uf; // Preenche o estado
            currentPhotoBase64 = client.foto || ''; // Restaura a string Base64 da foto
            photoPreview.src = currentPhotoBase64 || 'https://via.placeholder.com/150'; // Exibe a foto salva no preview

            // Simula o clique no botão do tipo de documento correto
            document.querySelectorAll('.doc-btn').forEach(btn => { // Percorre botões do tipo de documento
                if (btn.getAttribute('data-doc') === client.tipoDoc) btn.click(); // Aciona o botão correspondente ao registro
            }); // Fim da seleção de documento

            btnCreate.classList.add('hidden'); // Esconde o botão de Cadastrar
            btnUpdate.classList.remove('hidden'); // Exibe o botão de Alterar
            btnCancel.classList.remove('hidden'); // Exibe o botão de Cancelar edição
            window.scrollTo({ top: 0, behavior: 'smooth' }); // Desloca suavemente a rolagem da página ao topo
        } // Fim da verificação de ID
    }); // Fim da busca pelo cliente
} // Fim da função editClient

// 3. ATUALIZAR CLIENTE (UPDATE)
btnUpdate.addEventListener('click', async () => { // Registra a execução da edição do cadastro
    const id = clientIdInput.value; // Coleta o ID armazenado no campo oculto
    if (!id || !validateForm()) return; // Garante a presença do ID e validações

    try { // Tenta enviar as alterações ao Firestore
        const clientRef = doc(db, "clientes", id); // Pega a referência do documento no banco pelo ID
        await updateDoc(clientRef, getFormData()); // Atualiza os campos com os dados novos do formulário
        alert('Cliente alterado com sucesso!'); // Notifica a alteração finalizada
        resetForm(); // Reseta o formulário limpando estados
        loadClients(); // Recarrega os registros atualizados na tabela
    } catch (error) { // Captura problemas de atualização
        console.error("Erro ao atualizar dados no Firestore: ", error); // Exibe o erro no console
    } // Fim do tratamento da atualização
}); // Fim do evento de edição

// 4. DELETAR CLIENTE (DELETE)
async function deleteClient(id) { // Função para remoção de registro do cliente
    if (confirm('Deseja realmente excluir este cliente?')) { // Confirmação prévia de exclusão do usuário
        try { // Inicia procedimento de exclusão
            await deleteDoc(doc(db, "clientes", id)); // Remove o documento do banco via Firestore API
            alert('Cliente excluído com sucesso.'); // Informa a remoção bem sucedida
            loadClients(); // Recarrega a listagem de clientes atualizada
        } catch (error) { // Captura falhas de exclusão no Firestore
            console.error("Erro ao excluir documento do banco: ", error); // Exibe os detalhes no console
        } // Fim da tentativa de remoção
    } // Fim do teste de confirmação
} // Fim da função deleteClient

// CONSULTA E FILTRO DE CLIENTES POR TEXTO
document.getElementById('btn-search').addEventListener('click', async () => { // Registra escutador para a consulta de clientes
    const searchTerm = document.getElementById('search-input').value.toLowerCase().trim(); // Lê o termo pesquisado em caixa baixa
    const snapshot = await getDocs(collection(db, "clientes")); // Lê os dados dos clientes

    // Realiza a filtragem em memória para simular busca por nome ou documento
    const filteredDocs = []; // Array temporário para manter o resultado filtrado
    snapshot.forEach(docSnap => { // Itera sobre cada um dos clientes do banco
        const data = docSnap.data(); // Pega o objeto interno de dados do cliente
        if (data.nome.toLowerCase().includes(searchTerm) || data.doc.includes(searchTerm)) { // Verifica correspondência no Nome ou Documento
            filteredDocs.push(docSnap); // Inclui no array filtrado em caso de sucesso na busca
        } // Fim do filtro de checagem
    }); // Fim da iteração de busca

    clientsTbody.innerHTML = ''; // Limpa visualmente a tabela para novos dados
    filteredDocs.forEach(docSnap => { // Renderiza apenas os clientes que passaram na busca
        const client = docSnap.data(); // Coleta dados
        const id = docSnap.id; // Coleta ID
        const tr = document.createElement('tr'); // Instancia a linha
        tr.innerHTML = `
      <td><img src="${client.foto || 'https://via.placeholder.com/40'}" class="client-thumb" alt="Foto"></td>
      <td>${client.nome}</td>
      <td>${client.tipoDoc}: ${client.doc}</td>
      <td>${client.email}</td>
      <td>${client.city}/${client.uf}</td>
      <td class="no-print">
        <button class="btn warning btn-edit" data-id="${id}">Editar</button>
        <button class="btn danger btn-delete" data-id="${id}">Excluir</button>
        <button class="btn info btn-print-single" data-id="${id}">Imprimir</button>
      </td>
    `; // Preenche com a mesma estrutura
        clientsTbody.appendChild(tr); // Adiciona na tabela
    }); // Fim do loop de filtrados
    bindTableButtons(); // Re-vincula os escutadores nos elementos filtrados recém-criados
}); // Fim da consulta

// RELATÓRIOS E OPÇÕES DE IMPRESSÃO VIA CSS PRINT

// IMPRESSÃO GERAL (TODOS OS CLIENTES)
document.getElementById('print-all').addEventListener('click', () => { // Listener do relatório geral
    triggerPrint("Relatório Geral de Clientes"); // Dispara a caixa de impressão informando o título do relatório
}); // Fim da impressão geral

// IMPRESSÃO FILTRADA POR CIDADE
document.getElementById('print-city').addEventListener('click', async () => { // Listener para impressão filtrada por Cidade
    const cityFilter = document.getElementById('print-city-filter').value.trim(); // Coleta a cidade informada
    if (!cityFilter) return alert('Digite uma cidade para filtrar a impressão.'); // Exige o preenchimento da cidade

    const q = query(collection(db, "clientes"), where("city", "==", cityFilter)); // Cria consulta condicional na base de dados
    const querySnapshot = await getDocs(q); // Executa a busca condicional no Firestore
    await loadClients(querySnapshot); // Atualiza a tabela apenas com as entradas retornadas
    triggerPrint(`Relatório de Clientes - Cidade: ${cityFilter}`); // Dispara diálogo de impressão do navegador
}); // Fim da impressão por cidade

// IMPRESSÃO FILTRADA POR ESTADO (UF)
document.getElementById('print-uf').addEventListener('click', async () => { // Listener para impressão filtrada por UF
    const ufFilter = document.getElementById('print-uf-filter').value.trim().toUpperCase(); // Coleta e padroniza a UF em caixa alta
    if (!ufFilter) return alert('Digite a UF para filtrar a impressão.'); // Exige o preenchimento da UF

    const q = query(collection(db, "clientes"), where("uf", "==", ufFilter)); // Monta a query filtrando pela propriedade "uf"
    const querySnapshot = await getDocs(q); // Busca registros no Firestore
    await loadClients(querySnapshot); // Alimenta a tabela visual com a resposta da query
    triggerPrint(`Relatório de Clientes - Estado (UF): ${ufFilter}`); // Dispara caixa de diálogo de impressão
}); // Fim da impressão por UF

// IMPRESSÃO INDIVIDUAL DE UM CLIENTE
async function printSingleClient(id) { // Função de impressão para um registro isolado
    const snapshot = await getDocs(collection(db, "clientes")); // Lê coleção do banco
    const filtered = []; // Cria estrutura para conter o item único
    snapshot.forEach(docSnap => { // Percorre a lista completa
        if (docSnap.id === id) filtered.push(docSnap); // Mantém no vetor apenas o cliente do ID informado
    }); // Fim da busca individual

    clientsTbody.innerHTML = ''; // Esvazia o corpo da tabela
    filtered.forEach(docSnap => { // Adiciona apenas o registro filtrado
        const client = docSnap.data(); // Lê as propriedades do cliente selecionado
        const tr = document.createElement('tr'); // Cria elemento TR
        tr.innerHTML = `
      <td><img src="${client.foto || 'https://via.placeholder.com/40'}" class="client-thumb" alt="Foto"></td>
      <td>${client.nome}</td>
      <td>${client.tipoDoc}: ${client.doc}</td>
      <td>${client.email}</td>
      <td>${client.city}/${client.uf}</td>
      <td class="no-print"></td>
    `; // Preenche as células do cliente
        clientsTbody.appendChild(tr); // Insere no DOM
    }); // Fim da renderização única

    triggerPrint(`Relatório Individual do Cliente`); // Dispara o gerenciador de impressão
} // Fim do printSingleClient

// DISPARADOR GERAL DE IMPRESSÃO
function triggerPrint(title) { // Função de suporte para formatação de cabeçalhos e disparo do comando window.print
    document.querySelector('#print-header h1').textContent = title; // Ajusta o título do cabeçalho de impressão
    document.getElementById('print-date').textContent = `Gerado em: ${new Date().toLocaleString('pt-BR')}`; // Adiciona carimbo de data/hora atual na folha
    window.print(); // Invoca a caixa padrão de impressão do sistema operacional/navegador
    loadClients(); // Restaura a visualização da listagem completa após fechar/concluir a impressão
} // Fim da função triggerPrint

// FUNÇÕES AUXILIARES DE FORMULÁRIO E VALIDAÇÕES

function getFormData() { // Função que extrai e constrói o objeto de dados a partir dos campos
    return { // Retorna objeto plano com os valores dos campos
        nome: clientNameInput.value.trim(), // Captura o valor digitado no Nome
        tipoDoc: currentDocType, // Captura o tipo do documento selecionado
        doc: clientDocInput.value.trim(), // Captura o número do documento
        email: clientEmailInput.value.trim(), // Captura o e-mail inserido
        cep: clientCepInput.value.trim(), // Captura o CEP informado
        street: clientStreetInput.value.trim(), // Captura o logradouro
        number: clientNumberInput.value.trim(), // Captura o número da residência
        complement: clientComplementInput.value.trim(), // Captura o complemento
        neighborhood: clientNeighborhoodInput.value.trim(), // Captura o bairro retornado/editado
        city: clientCityInput.value.trim(), // Captura a cidade do cliente
        uf: clientUfInput.value.trim(), // Captura a sigla da UF
        foto: currentPhotoBase64 // Guarda o payload Base64 completo da imagem
    }; // Fim do objeto
} // Fim do getFormData

function validateForm() { // Função de validação de consistência dos dados inseridos
    if (!clientNameInput.value.trim() || !clientDocInput.value.trim() || !clientEmailInput.value.trim()) { // Checa campos mínimos
        alert('Por favor, preencha os campos obrigatórios (Nome, Documento e E-mail).'); // Alerta o usuário da inconsistência
        return false; // Retorna falha de validação
    } // Fim da checagem
    return true; // Retorna validação aceita e confirmada
} // Fim da função validateForm

function resetForm() { // Reseta os controles do formulário para o estado padrão limpo
    clientForm.reset(); // Limpa entradas nativas do elemento de formulário
    clientIdInput.value = ''; // Descarta o ID de edição guardado no campo oculto
    currentPhotoBase64 = ''; // Limpa a imagem armazenada na memória da aplicação
    photoPreview.src = 'https://via.placeholder.com/150'; // Restaura a imagem padrão no preview
    btnCreate.classList.remove('hidden'); // Exibe novamente o botão para Cadastrar
    btnUpdate.classList.add('hidden'); // Esconde o botão para Alterar
    btnCancel.classList.add('hidden'); // Esconde o botão para Cancelar
    stopWebcam(); // Garante o desligamento do hardware de vídeo se ativo
} // Fim da limpeza de formulário

btnCancel.addEventListener('click', resetForm); // Atribui evento de clique para redefinir o formulário ao cancelar edição