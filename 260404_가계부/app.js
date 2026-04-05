document.addEventListener('DOMContentLoaded', () => {
    // --- View Navigation ---
    const viewOnboarding = document.getElementById('view-onboarding');
    const viewDashboard = document.getElementById('view-dashboard');
    
    // Onboarding Family Selection
    const familyOptions = document.querySelectorAll('.option-btn');
    const inviteSection = document.getElementById('invite-section');
    const btnStart = document.getElementById('btn-start');
    const btnInvite = document.getElementById('btn-invite');

    familyOptions.forEach(btn => {
        btn.addEventListener('click', () => {
            familyOptions.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            inviteSection.classList.remove('hidden');
        });
    });

    btnInvite.addEventListener('click', () => {
        btnInvite.textContent = '링크 복사 완료! ✔️';
        setTimeout(() => {
            btnInvite.textContent = '초대 링크 복사하기';
        }, 2000);
    });

    // Move to Dashboard
    btnStart.addEventListener('click', () => {
        viewOnboarding.classList.remove('active');
        viewOnboarding.classList.add('hidden');
        
        setTimeout(() => {
            viewDashboard.classList.remove('hidden');
            viewDashboard.classList.add('active');
        }, 200);
    });

    // Wait for the DOM to be fully loaded
    
    // --- Dynamic Chart Loading ---
    let categoryChartInstance = null;
    
    function updateChart(categoryTotals) {
        const ctx = document.getElementById('categoryChart');
        if (!ctx) return;
        
        const catList = ['식비', '잡화/마트', '교통비', '건강/의료', '주거/통신', '문화/여가', '미분류 지출'];
        const catColors = {
            '식비': '#3b82f6',
            '잡화/마트': '#10b981',
            '교통비': '#8b5cf6',
            '건강/의료': '#f59e0b',
            '주거/통신': '#ef4444',
            '문화/여가': '#ec4899',
            '미분류 지출': '#64748b'
        };

        let labels = [];
        let data = [];
        let bgColors = [];

        catList.forEach(cat => {
            if (categoryTotals[cat] && categoryTotals[cat] > 0) {
                labels.push(cat);
                data.push(categoryTotals[cat]);
                bgColors.push(catColors[cat]);
            }
        });

        // If no data, show a default empty ring
        if (data.length === 0) {
            labels = ['지출 없음'];
            data = [1];
            bgColors = ['#1e293b']; // Dark subtle color matching the glass background
        }

        if (categoryChartInstance) {
            categoryChartInstance.destroy();
        }

        Chart.defaults.color = '#94a3b8';
        Chart.defaults.font.family = "'Inter', sans-serif";

        categoryChartInstance = new Chart(ctx.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: bgColors,
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '75%',
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            pointStyle: 'circle'
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                if (context.label === '지출 없음') return ' 지출 내역이 없습니다';
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = Math.round((value / total) * 100);
                                return ` ${context.label}: ${value.toLocaleString()}원 (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    // --- Tesseract.js OCR Trigger ---
    const btnAddReceipt = document.getElementById('btn-add-receipt');
    const ocrOverlay = document.getElementById('ocr-overlay');
    const receiptUpload = document.getElementById('receipt-upload');
    const ocrStatusText = document.getElementById('ocr-status-text');
    const ocrProgress = document.getElementById('ocr-progress');

    const addActionModal = document.getElementById('add-action-modal');
    const btnActionScan = document.getElementById('btn-action-scan');
    const btnActionManual = document.getElementById('btn-action-manual');
    const btnActionCancel = document.getElementById('btn-action-cancel');
    
    const manualEntryModal = document.getElementById('manual-entry-modal');
    const btnManualSave = document.getElementById('btn-manual-save');
    const btnManualCancel = document.getElementById('btn-manual-cancel');

    // Button click opens Action Sheet
    btnAddReceipt.addEventListener('click', () => {
        addActionModal.classList.remove('hidden');
        addActionModal.style.display = 'flex';
    });

    btnActionCancel.addEventListener('click', () => {
        addActionModal.classList.add('hidden');
        setTimeout(() => addActionModal.style.display = '', 200);
    });

    btnActionScan.addEventListener('click', () => {
        addActionModal.classList.add('hidden');
        setTimeout(() => addActionModal.style.display = '', 200);
        receiptUpload.click();
    });

    btnActionManual.addEventListener('click', () => {
        addActionModal.classList.add('hidden');
        setTimeout(() => addActionModal.style.display = '', 200);
        
        // Setup initial datetime
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        document.getElementById('manual-datetime').value = now.toISOString().slice(0, 16);
        
        manualEntryModal.classList.remove('hidden');
        manualEntryModal.style.display = 'flex';
    });

    btnManualCancel.addEventListener('click', () => {
        manualEntryModal.classList.add('hidden');
        setTimeout(() => manualEntryModal.style.display = '', 200);
    });

    btnManualSave.addEventListener('click', () => {
        const name = document.getElementById('manual-name').value.trim();
        const amount = parseInt(document.getElementById('manual-amount').value, 10);
        const category = document.getElementById('manual-category').value;
        const datetimeRaw = document.getElementById('manual-datetime').value;

        if (!name || isNaN(amount) || !datetimeRaw) {
            alert('필수 항목을 모두 입력해주세요.');
            return;
        }

        const parsedDate = new Date(datetimeRaw);
        const iconMap = {
            "식비": "🍕", "잡화/마트": "🛒", "교통비": "🚕", 
            "건강/의료": "🏥", "주거/통신": "📱", "문화/여가": "🎬", "미분류 지출": "📄"
        };

        db.collection("transactions").add({
            store_name: "수동 등록",
            receipt_datetime: parsedDate.toISOString(),
            icon: iconMap[category] || "📄",
            name: name,
            category: category,
            amount: -(amount),
            emoji: '👍',
            payment_method: "수동 입력",
            card_company: "",
            timestamp: firebase.firestore.Timestamp.fromDate(parsedDate)
        }).then(() => {
            alert("지출 내역이 수동으로 등록되었습니다.");
            document.getElementById('manual-name').value = '';
            document.getElementById('manual-amount').value = '';
            manualEntryModal.classList.add('hidden');
        }).catch(err => {
            console.error("Error adding manually: ", err);
            alert("등록 중 오류가 발생했습니다.");
        });
    });

    // Gemini API Key Management
    const inputOpenAiKey = document.getElementById('input-openai-key');
    const btnSaveAiKey = document.getElementById('btn-save-ai-key');
    if (inputOpenAiKey && btnSaveAiKey) {
        // Load saved key
        const savedKey = localStorage.getItem('FAM_GEMINI_KEY');
        if (savedKey) inputOpenAiKey.value = savedKey;

        btnSaveAiKey.addEventListener('click', () => {
            const key = inputOpenAiKey.value.trim();
            if (key.startsWith('AIza')) {
                localStorage.setItem('FAM_GEMINI_KEY', key);
                alert('Google Gemini API 키가 기기에 안전하게 저장되었습니다!');
            } else {
                alert('유효하지 않은 API 키 형식입니다. AIza 로 시작해야 합니다.');
            }
        });
    }

    function fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = error => reject(error);
        });
    }

    // When file chosen, run Gemini 1.5 Flash Vision
    receiptUpload.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const apiKey = localStorage.getItem('FAM_GEMINI_KEY');
        if (!apiKey) {
            alert('설정 메뉴(⚙️)의 "🧠 구글 Gemini 분석 활성화"에서 먼저 API 키를 등록해주세요!');
            receiptUpload.value = '';
            return;
        }

        ocrOverlay.classList.remove('hidden');
        ocrStatusText.innerHTML = '영수증을 구글 클라우드 AI로<br>전송하고 있습니다...';
        ocrProgress.innerText = '0%';

        try {
            const base64Image = await fileToBase64(file);
            
            ocrStatusText.innerHTML = 'Gemini 2.5 Flash 엔진이<br>품목을 분석/분할 중입니다...';
            // Mock a progress bar for user experience since API takes a few seconds
            let simProgress = 10;
            const progressInterval = setInterval(() => {
                simProgress += Math.floor(Math.random() * 5) + 2;
                if (simProgress > 95) simProgress = 95;
                ocrProgress.innerText = simProgress + '%';
            }, 500);

            const payload = {
                system_instruction: {
                    parts: {
                        text: `You are an expert Korean receipt parsing AI. Your job is to extract EVERY SINGLE item purchased from the uploaded receipt image.
Do NOT just return a total. Itemize each product.
Respond ONLY with a raw JSON object.
The object MUST have this exact structure:
{
  "store_name": "가맹점명 (e.g. 이마트)",
  "receipt_datetime": "2024-04-04T14:30:00", // ISO format extracted from receipt. If time is missing use 12:00:00. If date missing use today.
  "payment_method": "신용카드", // Pick from: 신용카드, 체크카드, 간편결제, 현금, 기타
  "card_company": "현대카드", // If paid with a card, extract the card company name. Else empty string.
  "items": [
    {
      "name": "상품명 (e.g. 우유 1L)",
      "amount": 2500, // Number only
      "category": "식비" // Pick from: 식비, 잡화/마트, 교통비, 건강/의료, 주거/통신, 문화/여가, 미분류 지출
    }
  ]
}`
                    }
                },
                contents: [
                    {
                        parts: [
                            { text: "Parse all items from this receipt." },
                            {
                                inline_data: {
                                    mime_type: file.type || "image/jpeg",
                                    data: base64Image
                                }
                            }
                        ]
                    }
                ],
                generationConfig: {
                    responseMimeType: "application/json",
                    temperature: 0.1
                }
            };

            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            clearInterval(progressInterval);

            if (!response.ok) {
                const errData = await response.json();
                throw new Error("Gemini API Error: " + (errData.error?.message || response.statusText));
            }

            const data = await response.json();
            const rawJsonText = data.candidates[0].content.parts[0].text.trim();
            let parsedData = {};
            let items = [];
            try {
                const cleaned = rawJsonText.replace(/```json/g, '').replace(/```/g, '').trim();
                parsedData = JSON.parse(cleaned);
            } catch (jsonErr) {
                console.error("JSON parse failed", jsonErr);
                throw new Error("결과를 분석할 수 없습니다.");
            }

            if (Array.isArray(parsedData)) {
                items = parsedData;
                parsedData = { store_name: "알 수 없는 매장", receipt_datetime: new Date().toISOString(), items: items };
            } else {
                items = parsedData.items || [];
            }

            ocrProgress.innerText = '100%';
            ocrStatusText.innerHTML = `판독 성공!<br>총 ${items.length}개의 품목을 분할 저장합니다.`;
            
            saveVisionItemsToFirestore(parsedData);

            setTimeout(() => {
                ocrOverlay.classList.add('hidden');
                setTimeout(() => {
                    ocrStatusText.innerHTML = 'AI가 영수증의 글자를<br>스캔하여 분석하고 있습니다...';
                    ocrProgress.innerText = '0%';
                    receiptUpload.value = '';
                }, 500);
            }, 1500);

        } catch (err) {
            console.error(err);
            alert("영수증 분석 중 오류가 발생했습니다: " + err.message);
            ocrOverlay.classList.add('hidden');
            receiptUpload.value = '';
        }
    });

    // --- Bottom Navigation Logic ---
    const navItems = document.querySelectorAll('.nav-item');
    const appViews = {
        '홈': document.getElementById('view-dashboard'),
        '분석': document.getElementById('view-analytics'),
        '목표': document.getElementById('view-goals'),
        '설정': document.getElementById('view-settings')
    };

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            Object.values(appViews).forEach(view => {
                if (view) {
                    view.classList.remove('active');
                    view.classList.add('hidden');
                }
            });

            const viewName = item.querySelector('span:last-child').innerText;
            const targetView = appViews[viewName];
            if (targetView) {
                targetView.classList.remove('hidden');
                targetView.classList.add('active');
            }
        });
    });

    // --- All Transactions View Logic ---
    const btnSeeAll = document.getElementById('btn-see-all-tx');
    const btnBackTx = document.getElementById('btn-back-tx');
    const viewTransactions = document.getElementById('view-transactions');

    if (btnSeeAll) {
        btnSeeAll.addEventListener('click', () => {
            document.getElementById('view-dashboard').classList.add('hidden');
            document.getElementById('view-dashboard').classList.remove('active');
            viewTransactions.classList.remove('hidden');
            viewTransactions.classList.add('active');
        });
    }

    if (btnBackTx) {
        btnBackTx.addEventListener('click', () => {
            viewTransactions.classList.add('hidden');
            viewTransactions.classList.remove('active');
            document.getElementById('view-dashboard').classList.remove('hidden');
            document.getElementById('view-dashboard').classList.add('active');
        });
    }

    // --- Emoji Reaction Logic ---
    const emojiList = ['👍', '❤️', '😐', '🤔', '🎉'];
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('btn-emoji')) {
            const currentEmoji = e.target.innerText;
            let nextIndex = emojiList.indexOf(currentEmoji) + 1;
            if (nextIndex >= emojiList.length) nextIndex = 0;
            
            e.target.style.transform = 'scale(1.3)';
            setTimeout(() => {
                e.target.innerText = emojiList[nextIndex];
                e.target.style.transform = 'scale(1)';
            }, 100);
        }
    });

    // --- Goal Cheering Logic ---
    const btnCheer = document.getElementById('btn-cheer');
    if (btnCheer) {
        btnCheer.addEventListener('click', (e) => {
            btnCheer.innerText = '가족들에게 응원을 보냈어요! 🚀';
            btnCheer.style.backgroundColor = 'var(--accent-color)';
            
            for (let i = 0; i < 5; i++) {
                const flyEmoji = document.createElement('div');
                flyEmoji.innerText = ['👏', '🎉', '💖', '🔥'][Math.floor(Math.random() * 4)];
                flyEmoji.style.position = 'absolute';
                flyEmoji.style.left = e.clientX + (Math.random() * 40 - 20) + 'px';
                flyEmoji.style.top = e.clientY + 'px';
                flyEmoji.style.fontSize = '24px';
                flyEmoji.style.pointerEvents = 'none';
                flyEmoji.style.transition = 'all 1s ease-out';
                flyEmoji.style.zIndex = '100';
                document.body.appendChild(flyEmoji);
                
                setTimeout(() => {
                    flyEmoji.style.transform = `translate(${Math.random() * 60 - 30}px, -100px) scale(1.5)`;
                    flyEmoji.style.opacity = '0';
                }, 50);
                
                setTimeout(() => {
                    flyEmoji.remove();
                }, 1000);
            }

            setTimeout(() => {
                btnCheer.innerText = '가족 응원하기 👏';
                btnCheer.style.backgroundColor = 'var(--primary-color)';
            }, 2000);
        });
    }

    // --- Settings Sub-Views Logic ---
    const settingsOpts = {
        'opt-ai': document.getElementById('view-settings-ai'),
        'opt-family': document.getElementById('view-settings-family'),
        'opt-finance': document.getElementById('view-settings-finance'),
        'opt-privacy': document.getElementById('view-settings-privacy'),
        'opt-noti': document.getElementById('view-settings-noti')
    };

    Object.keys(settingsOpts).forEach(optId => {
        const btn = document.getElementById(optId);
        if (btn && settingsOpts[optId]) {
            btn.addEventListener('click', () => {
                document.getElementById('view-settings').classList.add('hidden');
                document.getElementById('view-settings').classList.remove('active');
                
                settingsOpts[optId].classList.remove('hidden');
                settingsOpts[optId].classList.add('active');
            });
        }
    });

    // Sub-views Back buttons
    const backBtns = document.querySelectorAll('.btn-back-settings');
    backBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const currentView = e.target.closest('.view');
            if (currentView) {
                currentView.classList.add('hidden');
                currentView.classList.remove('active');
            }
            
            document.getElementById('view-settings').classList.remove('hidden');
            document.getElementById('view-settings').classList.add('active');
        });
    });

    function saveVisionItemsToFirestore(parsedData) {
        if (typeof db === 'undefined') {
            alert("🔥 데이터베이스 연결이 없습니다. Firebase 설정을 확인해주세요!");
            return;
        }

        const itemsArray = parsedData.items || [];
        const storeName = parsedData.store_name || "알 수 없는 매장";
        const receiptDatetime = parsedData.receipt_datetime || new Date().toISOString();
        const paymentMethod = parsedData.payment_method || "기타";
        const cardCompany = parsedData.card_company || "";

        if (!Array.isArray(itemsArray) || itemsArray.length === 0) {
            alert("영수증에서 품목을 찾지 못했습니다.");
            return;
        }

        db.collection("transactions")
          .where("store_name", "==", storeName)
          .where("receipt_datetime", "==", receiptDatetime)
          .limit(1)
          .get()
          .then((querySnapshot) => {
              if (!querySnapshot.empty) {
                  if (!confirm(`이미 "${storeName}"의 결제 내역이 동일한 시각에 등록된 것 같습니다. 중복으로 등록하시겠습니까?`)) {
                      return;
                  }
              }
              proceedToBatchWrite();
          })
          .catch(err => {
              console.error("Dup check error:", err);
              proceedToBatchWrite(); // Proceed anyway on error
          });

        function proceedToBatchWrite() {
            const iconMap = {
                "식비": "🍕",
                "잡화/마트": "🛒",
                "교통비": "🚕",
                "건강/의료": "🏥",
                "주거/통신": "📱",
                "문화/여가": "🎬",
                "미분류 지출": "📄"
            };

            const batch = db.batch();
            const txRef = db.collection("transactions");

            const parsedDate = new Date(receiptDatetime);
            const finalTimestamp = isNaN(parsedDate.getTime()) ? firebase.firestore.FieldValue.serverTimestamp() : firebase.firestore.Timestamp.fromDate(parsedDate);

            itemsArray.forEach(item => {
                const newDocRef = txRef.doc();
                const cat = item.category || "미분류 지출";
                const amt = parseInt(item.amount, 10) || 0;
                
                batch.set(newDocRef, {
                    store_name: storeName,
                    receipt_datetime: receiptDatetime,
                    payment_method: paymentMethod,
                    card_company: cardCompany,
                    icon: iconMap[cat] || "📄",
                    name: (item.name || "알 수 없는 상품") + ' (AI 스캔)',
                    category: cat,
                    amount: -(amt), // 지출이므로 음수
                    emoji: '👍',
                    timestamp: finalTimestamp
                });
            });

            batch.commit()
                .then(() => console.log(`Vision OCR: Successfully batched ${itemsArray.length} items.`))
                .catch(err => {
                    console.error("Batch write failed", err);
                    alert("데이터베이스 다중 저장에 실패했습니다.");
                });
        }
    }

    // --- Listen to Firebase Transactions ---
    const txContainer = document.querySelector('#view-dashboard .transaction-list');
    const txContainerAll = document.querySelector('#view-transactions .transaction-list');
    
    let currentFilterDate = new Date();
    let unsubscribeTx = null;

    function listenToTransactionsByMonth(targetDate) {
        if (typeof db === 'undefined') {
            txContainer.innerHTML = txContainer.querySelector('.list-header').outerHTML + 
                `<div style="padding:20px; color:#ef4444; text-align:center;">
                    Firebase 초기화 실패 🚨<br>db.js 파일을 확인해주세요.
                 </div>`;
            return;
        }

        if (unsubscribeTx) unsubscribeTx();

        const startOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
        const endOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 1);
        
        const label = document.getElementById('current-month-label');
        if (label) label.innerText = `${targetDate.getFullYear()}년 ${targetDate.getMonth() + 1}월`;

        unsubscribeTx = db.collection("transactions")
          .where("timestamp", ">=", firebase.firestore.Timestamp.fromDate(startOfMonth))
          .where("timestamp", "<", firebase.firestore.Timestamp.fromDate(endOfMonth))
          .orderBy("timestamp", "desc")
          .limit(100)
          .onSnapshot((querySnapshot) => {
              // Get the Headers
              const dashHeader = txContainer.querySelector('.list-header').outerHTML;
              let allContent = '';
              
              let totalSpent = 0;
              let categoryTotals = {};
              if (querySnapshot.empty) {
                  allContent = '<p style="text-align:center; padding: 20px; color:var(--text-muted);">이 달의 내역이 없습니다.</p>';
                  dashHtml = dashHeader + '<p style="text-align:center; padding: 10px; color:var(--text-muted); font-size: 14px;">아직 내역이 없습니다.</p>';
              } else {
                  let count = 0;
                  let dashHtmlBuilder = dashHeader;
                  querySnapshot.forEach((doc) => {
                      const data = doc.data();
                      let timeStr = '방금 전';
                      let fullDateStr = '방금 전';
                      if (data.timestamp) {
                          const d = data.timestamp.toDate();
                          const hh = d.getHours().toString().padStart(2, '0');
                          const mm = d.getMinutes().toString().padStart(2, '0');
                          timeStr = `${d.getMonth()+1}월 ${d.getDate()}일 ${hh}:${mm}`;
                          fullDateStr = `${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 ${hh}:${mm}`;
                      }
                      
                      // Calculate Total Spent (assuming amount is negative for expenses)
                      if (data.amount < 0) {
                          const absAmt = Math.abs(data.amount);
                          totalSpent += absAmt;
                          const catName = typeof data.category === 'string' ? data.category : '미분류 지출';
                          categoryTotals[catName] = (categoryTotals[catName] || 0) + absAmt;
                      } else if (data.amount > 0 && typeof data.category === 'string' && data.category !== '수입') {
                          // if for some reason it was saved positive
                          totalSpent += data.amount;
                          const catName = typeof data.category === 'string' ? data.category : '미분류 지출';
                          categoryTotals[catName] = (categoryTotals[catName] || 0) + data.amount;
                      }

                      const positiveAmt = Math.abs(data.amount).toLocaleString();

                      let paymentStr = data.payment_method || '알 수 없음';
                      if (data.card_company && data.card_company.trim() !== '') {
                          paymentStr += ` (${data.card_company})`;
                      }

                      allContent += `
                          <div class="tx-item clickable-tx" style="animation: fadeIn 0.4s ease-out; cursor:pointer;" data-id="${doc.id}" data-name="${data.name}" data-date="${fullDateStr}" data-amt="${positiveAmt}" data-cat="${data.category}" data-emoji="${data.emoji}" data-payment="${paymentStr}">
                              <div class="tx-icon">${data.icon}</div>
                              <div class="tx-info">
                                  <span class="tx-name">${data.name}</span>
                                  <span class="tx-date">${timeStr} • ${data.category}</span>
                              </div>
                              <div class="tx-amount" style="color:var(--text-main);">${positiveAmt}원</div>
                              <button class="btn-emoji">${data.emoji}</button>
                              <button class="btn-delete-tx" data-id="${doc.id}" style="background:transparent; border:none; font-size:16px; cursor:pointer; margin-left:8px; padding:4px;" title="삭제하기">🗑️</button>
                          </div>
                      `;
                      
                      if (count < 2) {
                          dashHtmlBuilder += `
                              <div class="tx-item clickable-tx" style="animation: fadeIn 0.4s ease-out; cursor:pointer;" data-id="${doc.id}" data-name="${data.name}" data-date="${fullDateStr}" data-amt="${positiveAmt}" data-cat="${data.category}" data-emoji="${data.emoji}" data-payment="${paymentStr}">
                                  <div class="tx-icon">${data.icon}</div>
                                  <div class="tx-info">
                                      <span class="tx-name">${data.name}</span>
                                      <span class="tx-date">${timeStr} • ${data.category}</span>
                                  </div>
                                  <div class="tx-amount" style="color:var(--text-main);">${positiveAmt}원</div>
                                  <button class="btn-emoji">${data.emoji}</button>
                              </div>
                          `;
                          count++;
                      }
                  });
                  dashHtml = dashHtmlBuilder;
              }
              
              txContainer.innerHTML = dashHtml;
              if (txContainerAll) {
                  txContainerAll.innerHTML = allContent;
              }
              
              // Re-attach see-all event listener since we overwrote the header
              const newBtnSeeAll = document.getElementById('btn-see-all-tx');
              if (newBtnSeeAll) {
                  newBtnSeeAll.addEventListener('click', () => {
                      document.getElementById('view-dashboard').classList.add('hidden');
                      document.getElementById('view-dashboard').classList.remove('active');
                      document.getElementById('view-transactions').classList.remove('hidden');
                      document.getElementById('view-transactions').classList.add('active');
                  });
              }

              currentTotalSpent = totalSpent;

              // Apply budget logic implicitly fetched
              updateBudgetUI();
              updateChart(categoryTotals);
              generateConsumptionReport(targetDate, totalSpent, categoryTotals);

          }, (error) => {
              console.error("Error getting documents: ", error);
              if (txContainer) {
                  txContainer.innerHTML = txContainer.querySelector('.list-header').outerHTML + 
                      `<div style="padding:20px; color:#ef4444; text-align:center;">
                          데이터베이스 연결 거부됨 🚨<br>
                          Firestore 보안 규칙이나 쿼리 인덱스를 확인해주세요.
                       </div>`;
              }
          });
    }

    // Initialize fetching for current month
    listenToTransactionsByMonth(currentFilterDate);

    // Filter Buttons
    const btnPrevMonth = document.getElementById('btn-prev-month');
    const btnNextMonth = document.getElementById('btn-next-month');
    
    if (btnPrevMonth && btnNextMonth) {
        btnPrevMonth.addEventListener('click', () => {
            currentFilterDate.setMonth(currentFilterDate.getMonth() - 1);
            listenToTransactionsByMonth(currentFilterDate);
        });
        btnNextMonth.addEventListener('click', () => {
            currentFilterDate.setMonth(currentFilterDate.getMonth() + 1);
            listenToTransactionsByMonth(currentFilterDate);
        });
    }

    // --- Delete Transaction Logic ---
    document.addEventListener('click', (e) => {
        const deleteBtn = e.target.closest('.btn-delete-tx');
        if (deleteBtn) {
            const docId = deleteBtn.getAttribute('data-id');
            if (!docId) return;
            
            if (confirm("이 소비 내역을 가계부에서 영구히 삭제하시겠습니까? (복구할 수 없습니다)")) {
                db.collection('transactions').doc(docId).delete()
                    .then(() => {
                        console.log("Transaction successfully deleted!");
                    })
                    .catch((error) => {
                        console.error("Error removing transaction: ", error);
                        alert("삭제 중 오류가 발생했습니다.");
                    });
            }
        }
    });

    // --- Dynamic Budget Logic ---
    let currentGlobalBudget = 0;
    let currentTotalSpent = 0;
    
    // Listen to Budget changes
    db.collection('settings').doc('budget').onSnapshot((doc) => {
        if (doc.exists) {
            currentGlobalBudget = doc.data().amount || 0;
        } else {
            currentGlobalBudget = 2000000; // Default budget 2 million
        }
        updateBudgetUI();
    });

    function updateBudgetUI() {
        const elTotalSpent = document.getElementById('ui-total-spent');
        const elRemainPercent = document.getElementById('ui-budget-remain-percent');
        const elRemainAmt = document.getElementById('ui-budget-remain-amt');
        const elBar = document.getElementById('ui-budget-bar');
        const elFeedback = document.getElementById('ui-budget-feedback');

        if (!elTotalSpent) return;

        if (currentGlobalBudget <= 0) {
            elTotalSpent.innerHTML = `${currentTotalSpent.toLocaleString()}<span class="currency">원</span><span style="font-size: 14px; color: var(--text-muted); font-weight: normal; margin-left: 8px;">/ 예산 미설정</span>`;
            elRemainPercent.innerText = "남은 예산 (예산 미설정)";
            elRemainAmt.innerText = "0원";
            elBar.style.width = "0%";
            elFeedback.className = "ai-feedback alert-warning";
            elFeedback.innerHTML = `<span class="icon">💡</span><p>우측 상단의 ✏️ 버튼을 눌러 한 달 생활비 예산을 설정해주세요.</p>`;
            return;
        }

        elTotalSpent.innerHTML = `${currentTotalSpent.toLocaleString()}<span class="currency">원</span><span style="font-size: 16px; color: var(--text-muted); font-weight: normal; margin-left: 8px;">/ ${currentGlobalBudget.toLocaleString()}원</span>`;

        const remaining = currentGlobalBudget - currentTotalSpent;
        let p = Math.max(0, Math.min(100, Math.round((remaining / currentGlobalBudget) * 100)));
        let fillWidth = 100 - p; // How much spent

        if (remaining < 0) {
            elRemainPercent.innerText = "예산 초과!";
            elRemainAmt.innerText = `${Math.abs(remaining).toLocaleString()}원 오버!`;
            elRemainAmt.style.color = "var(--danger-color)";
            elBar.style.width = "100%";
            elBar.style.backgroundColor = "var(--danger-color)";
            elFeedback.className = "ai-feedback alert-warning";
            elFeedback.style.backgroundColor = "#fee2e2";
            elFeedback.innerHTML = `<span class="icon">🚨</span><p>이런! 이번 달 약속했던 생활비 예산을 초과했습니다. 지출을 멈춰주세요!</p>`;
        } else {
            elRemainPercent.innerText = `남은 예산 (${p}%)`;
            elRemainAmt.innerText = `${remaining.toLocaleString()}원`;
            elRemainAmt.style.color = "var(--text-main)";
            elBar.style.width = `${fillWidth}%`;
            elBar.style.backgroundColor = "var(--primary-color)";
            
            if (p < 20) {
                elFeedback.className = "ai-feedback alert-warning";
                elFeedback.innerHTML = `<span class="icon">⚠️</span><p>생활비 예산이 20% 미만입니다. 불필요한 결제를 줄이세요.</p>`;
            } else if (p > 50) {
                elFeedback.className = "ai-feedback alert-success";
                elFeedback.innerHTML = `<span class="icon">🎉</span><p>예산 관리가 아주 잘 되고 있습니다! 훌륭해요.</p>`;
            } else {
                elFeedback.className = "ai-feedback";
                elFeedback.innerHTML = `<span class="icon">👍</span><p>안정적인 소비 패턴입니다. 이번 주는 집밥 어떨까요?</p>`;
            }
        }
    }

    function generateConsumptionReport(currentDate, currentMonthSpent, currentCategoryTotals) {
        const elReportText = document.getElementById('ui-report-text');
        if (!elReportText || typeof db === 'undefined') return;

        elReportText.innerHTML = '<span style="color:var(--text-muted)">과거 지출 데이터를 분석하고 있습니다... ⏳</span>';

        const startOfPrevMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
        const endOfPrevMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);

        db.collection("transactions")
          .where("timestamp", ">=", firebase.firestore.Timestamp.fromDate(startOfPrevMonth))
          .where("timestamp", "<", firebase.firestore.Timestamp.fromDate(endOfPrevMonth))
          .get()
          .then((querySnapshot) => {
              if (querySnapshot.empty) {
                  // No past data to compare
                  const maxCat = Object.keys(currentCategoryTotals).reduce((a, b) => currentCategoryTotals[a] > currentCategoryTotals[b] ? a : b, "");
                  if (maxCat) {
                      elReportText.innerHTML = `첫 기록을 환영합니다! 🎉 이번 달은 <strong style="color:var(--primary-color)">${maxCat}</strong> 관련 지출이 가장 많네요.`;
                  } else {
                      elReportText.innerHTML = `아직 지출 내역이 없습니다. 중앙의 + 버튼을 눌러 새로운 지출을 등록해보세요! 😊`;
                  }
                  return;
              }

              let prevTotalSpent = 0;
              let prevCategoryTotals = {};
              
              querySnapshot.forEach((doc) => {
                  const data = doc.data();
                  if (data.amount < 0) {
                      const absAmt = Math.abs(data.amount);
                      prevTotalSpent += absAmt;
                      const catName = typeof data.category === 'string' ? data.category : '미분류 지출';
                      prevCategoryTotals[catName] = (prevCategoryTotals[catName] || 0) + absAmt;
                  } else if (data.amount > 0 && typeof data.category === 'string' && data.category !== '수입') {
                      prevTotalSpent += data.amount;
                      const catName = typeof data.category === 'string' ? data.category : '미분류 지출';
                      prevCategoryTotals[catName] = (prevCategoryTotals[catName] || 0) + data.amount;
                  }
              });

              let reportHtml = '';
              const diff = currentMonthSpent - prevTotalSpent;
              
              if (diff > 0) {
                  reportHtml += `지난 달 총 지출보다 벌써 <strong style="color:var(--danger-color)">${diff.toLocaleString()}원</strong>을 더 썼어요! 💸`;
              } else if (diff < 0) {
                  const saved = Math.abs(diff);
                  reportHtml += `<strong style="color:var(--accent-color)">${saved.toLocaleString()}원</strong>을 절약 중이네요! 가계부 작성이 큰 도움이 되고 있어요. 👍`;
              } else {
                  reportHtml += `지난 달과 소비 규모가 놀랍도록 비슷하네요. 📊`;
              }

              // Find biggest increase category
              let biggestCat = "";
              let biggestDiff = 0;
              Object.keys(currentCategoryTotals).forEach(cat => {
                  const pVal = prevCategoryTotals[cat] || 0;
                  const cVal = currentCategoryTotals[cat] || 0;
                  if (cVal - pVal > biggestDiff) {
                      biggestDiff = cVal - pVal;
                      biggestCat = cat;
                  }
              });

              if (biggestCat && biggestDiff > 0) {
                  reportHtml += `<br><span style="font-size: 13px; color: var(--warning-color); margin-top: 8px; display: inline-block;">⚠️ 지난 달보다 <strong>${biggestCat}</strong> 지출이 <strong style="color:var(--text-main)">${biggestDiff.toLocaleString()}원</strong> 더 늘었습니다.</span>`;
              }

              elReportText.innerHTML = reportHtml;

          })
          .catch((error) => {
              console.error("Error generating report: ", error);
              elReportText.innerHTML = `<span style="color:var(--danger-color)">분석 중 오류가 발생했습니다.</span>`;
          });
    }

    const btnEditBudget = document.getElementById('btn-edit-budget');
    if (btnEditBudget) {
        btnEditBudget.addEventListener('click', () => {
            const tempVal = prompt("이번 달 가족의 목표 생활비 예산을 숫자로 입력해주세요.\n(예: 3000000)", currentGlobalBudget);
            if (tempVal !== null && !isNaN(parseInt(tempVal.replace(/,/g, '')))) {
                const num = parseInt(tempVal.replace(/,/g, ''), 10);
                db.collection('settings').doc('budget').set({ amount: num })
                    .then(() => alert("예산이 설정되었습니다!"))
                    .catch(e => alert("저장 실패: " + e.message));
            }
        });
    }

    // --- Modal Logic ---
    const txDetailModal = document.getElementById('tx-detail-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    
    document.addEventListener('click', (e) => {
        // Handle clicking on a transaction list item (except the delete button)
        const clickedTx = e.target.closest('.clickable-tx');
        if (clickedTx && !e.target.closest('.btn-delete-tx')) {
            const name = clickedTx.getAttribute('data-name');
            const date = clickedTx.getAttribute('data-date');
            const amt = clickedTx.getAttribute('data-amt');
            const cat = clickedTx.getAttribute('data-cat');
            const emoji = clickedTx.getAttribute('data-emoji');
            const payment = clickedTx.getAttribute('data-payment');
            
            document.getElementById('modal-tx-name').innerText = name;
            document.getElementById('modal-tx-meta').innerText = `${date} • ${cat}`;
            document.getElementById('modal-tx-amt').innerText = `${amt}원`;
            document.getElementById('modal-tx-timestamp').innerText = date;
            document.getElementById('modal-tx-method').innerText = payment || '기록 없음';
            document.getElementById('modal-tx-emoji').innerText = emoji;
            
            // Check if it's AI
            if (name.includes('AI') || name.includes('스마트')) {
                document.getElementById('modal-tx-ai').innerText = "O (스마트 스캔)";
                document.getElementById('modal-tx-ai').style.color = "var(--primary-color)";
                document.getElementById('modal-tx-ai').style.fontWeight = "bold";
            } else {
                document.getElementById('modal-tx-ai').innerText = "X (수동 입력)";
                document.getElementById('modal-tx-ai').style.color = "var(--placeholder-color)";
                document.getElementById('modal-tx-ai').style.fontWeight = "normal";
            }

            txDetailModal.classList.remove('hidden');
            txDetailModal.style.display = 'flex';
        }
    });

    if (btnCloseModal) {
        btnCloseModal.addEventListener('click', () => {
            txDetailModal.classList.add('hidden');
            txDetailModal.style.display = 'none';
        });
    }

});
